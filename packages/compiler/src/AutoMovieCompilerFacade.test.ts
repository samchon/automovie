import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerStorage,
  IAutoMovieGarmentDeclaration,
  IAutoMovieResult,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { types } from "node:util";
import vm from "node:vm";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "./AutoMovieCompiler";
import { finding } from "./internal/diagnostics/finding";
import { createDatabase } from "./internal/records/createDatabase";
import { box } from "./internal/test/box";
import { createBarrierStaging } from "./internal/test/createBarrierStaging";
import { read } from "./internal/test/read";
import { stillFilm } from "./internal/test/stillFilm";
import { AutoMovieCompilerMotionLoading } from "./services/AutoMovieCompilerMotionLoading";
import { AutoMovieCompilerRecording } from "./services/AutoMovieCompilerRecording";

describe("AutoMovieCompiler static facades", (): void => {
  test("names scoped garment ports before cutting and preserves an independent strip on failure", () => {
    const strip = (id: string, value: number): IAutoMovieGarmentDeclaration.IGroup => ({
      count: { name: id + ".courses", value, least: 1, reason: "A strip needs a course." },
      first: 1, index: "i",
      each: {
        pieces: [{
          id: id + ".{i}", grain: { x: 0, y: 1 },
          runs: [
            { id: "bottom", from: { x: 0, y: 0 }, allowance: 0 },
            { id: "right", from: { x: 1, y: 0 }, allowance: 0 },
            { id: "top", from: { x: 1, y: 1 }, allowance: 0 },
            { id: "left", from: { x: 0, y: 1 }, allowance: 0 },
          ],
        }],
        ports: {
          [id + ".start.{i}"]: {
            runs: [{ piece: id + ".{i}", run: "left" }],
            spans: [{ panel: id + ".{i}", edge: "left", from: 0, to: 1 }],
          },
        },
      },
    });
    const valid = strip("outer", 2);
    const input = {
      pieces: [], groups: [valid, strip("lining", -1)],
      limits: [{
        path: "lining.courses", value: -1, minimum: 1, maximum: 0xffff_ffff,
        whole: true, reason: "A strip needs a course.",
      }],
    };
    const before = structuredClone(input);
    const expanded = AutoMovieCompiler.expandGarmentGroups(input);
    assert.ok(!expanded.success);
    assert.deepEqual(expanded.errors.map(({ path, value }) => [path, value]), [["$.lining.courses", -1]]);
    assert.deepEqual(expanded.value.pieces?.map(({ id }) => id), ["outer.1", "outer.2"]);
    assert.deepEqual(expanded.value.ports?.["outer.start.2"], {
      runs: [{ piece: "outer.2", run: "left" }],
      spans: [{ panel: "outer.2", edge: "left", from: 0, to: 1 }],
    });
    assert.deepEqual(input, before);
    const repaired = AutoMovieCompiler.expandGarmentGroups({ groups: [valid, strip("lining", 1)] });
    assert.ok(repaired.success);
    assert.deepEqual(repaired.value.pieces?.map(({ id }) => id), ["outer.1", "outer.2", "lining.1"]);
  });

  test("builds independent declarations only after admitting the entire count", () => {
    const collect = AutoMovieCompiler.collection;
    const calls: number[] = [];
    const build = (index: number) => {
      calls.push(index);
      return { id: `plate-${index}` };
    };
    assert.deepEqual(collect(0, 0, 3, build), { success: true, value: [] });
    for (const raw of [-1, 0, 1.5, 4, NaN, Infinity, 2 ** 32]) {
      const result = collect(raw, 1, 3, build);
      assert.ok(!result.success);
      assert.deepEqual(result.value, []);
      assert.deepEqual(result.errors.map(({ path, value, feasible }) => [path, value, feasible]), [
        ["$.count", raw, { kind: "range", minimum: 1, maximum: 3, whole: true, unit: "" }],
      ]);
    }
    const invalid = collect(-1, -2, 2 ** 32, build);
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map((error) => error.path), ["$.least", "$.most", "$.count"]);
    const reversed = collect(1, 2, 1, build);
    assert.ok(!reversed.success);
    assert.deepEqual(reversed.errors.map((error) => error.path), ["$.most"]);
    assert.deepEqual(calls, []);
    assert.deepEqual(collect(3, 1, 3, build), {
      success: true, value: [{ id: "plate-0" }, { id: "plate-1" }, { id: "plate-2" }],
    });
    assert.deepEqual(calls, [0, 1, 2]);
    assert.deepEqual(collect(1, 1, 0xffff_ffff, String), { success: true, value: ["0"] });
  });

  test.each([false, true])("uses host brands across masked edits, refusals and restoration (specific hooks %s)", (specific) => {
    const probes = new Map<object, string[]>();
    function count(name: string, check: (item: object) => boolean) {
      return (item: object): boolean => {
        probes.get(item)?.push(name);
        return check(item);
      };
    }
    const brands: AutoMovieCompiler.IBrands = {
      isMap: count("map", types.isMap),
      isSet: count("set", types.isSet),
      isAnyArrayBuffer: count("any", types.isAnyArrayBuffer),
      ...(specific ? {
        isArrayBuffer: count("ordinary", types.isArrayBuffer),
        isSharedArrayBuffer: count("shared", types.isSharedArrayBuffer),
      } : {}),
    };
    using compiler = new AutoMovieCompiler({ brands });
    const original = { ...box(), extra: { x: 2 } };
    assert.ok(compiler.add(original).success);
    const edit = (extra: object) => {
      const value = { ...box(), extra };
      return compiler.update(value);
    };
    function mask(item: object): object {
      probes.set(item, []);
      return Object.setPrototypeOf(Object.assign(item, { x: 2 }), Object.prototype);
    }
    const map = mask(new Map([[1, 2]]));
    const set = mask(new Set([1]));
    const shared = mask(new SharedArrayBuffer(8));
    const bytes = new Uint8Array(16);
    const ordinary = mask(bytes.buffer);
    function measuredEdit(item: object) {
      const lengths = [ArrayBuffer, SharedArrayBuffer].map((type) =>
        Object.getOwnPropertyDescriptor(type.prototype, "byteLength")!.get!);
      const reads = [0, 0];
      try {
        for (const [index, getter] of lengths.entries()) {
          Object.defineProperty(getter, "call", {
            configurable: true,
            value(receiver: object) {
              if (receiver === item) reads[index]!++;
              return Reflect.apply(getter, receiver, []);
            },
          });
        }
        return { result: edit(item), reads };
      } finally {
        for (const getter of lengths) Reflect.deleteProperty(getter, "call");
      }
    }
    assert.equal(edit(map).value, true);
    assert.equal(edit(map).value, false);
    assert.equal(edit(original.extra).value, true);
    for (const denied of [set, shared]) {
      const pin = compiler.pin();
      const accepted = pin.model.compile("box");
      assert.ok(accepted.success);
      const { result: refused, reads } = measuredEdit(denied);
      assert.ok(!refused.success);
      assert.deepEqual(reads, denied === shared && !specific ? [1, 1] : [0, 0]);
      assert.deepEqual(refused.errors.map(({ kind }) => kind), ["unsupported"]);
      const live = compiler.model.compile("box");
      assert.ok(!live.success && live.errors.some(({ kind }) => kind === "unsupported"));
      assert.deepEqual(pin.model.compile("box"), accepted);
      assert.ok(compiler.update(original).success);
      pin.release();
      pin.release();
      const released = pin.model.compile("box");
      assert.ok(!released.success && released.errors[0]?.kind === "stale");
      assert.deepEqual(compiler.model.compile("box"), accepted);
    }
    const first = measuredEdit(ordinary);
    assert.equal(first.result.value, true);
    assert.deepEqual(first.reads, [1, 0]);
    assert.equal(edit(ordinary).value, false);
    const view = bytes.subarray(4, 7);
    assert.equal(edit(view).value, true);
    bytes[5] = 42;
    assert.equal(edit(view).value, true);
    assert.equal(edit(Uint8Array.of(0, 42, 0)).value, false);
    assert.equal(edit(original.extra).value, true);
    assert.equal(edit(original.extra).value, false);
    assert.deepEqual(new Set(probes.get(map)), new Set(["map"]));
    assert.ok(probes.get(set)!.includes("set"));
    for (const item of [ordinary, shared]) assert.ok(probes.get(item)!.includes("any"));
    if (specific) {
      assert.ok(probes.get(ordinary)!.includes("ordinary"));
      assert.ok(probes.get(shared)!.includes("shared"));
    }
  });

  test("digest is canonical across key order, distinguishes -0, handles typed arrays and offset views, and refuses non-plain values", (): void => {
    assert.equal(
      AutoMovieCompiler.digest({ a: 1, b: { c: 2, d: 3 } }),
      AutoMovieCompiler.digest({ b: { d: 3, c: 2 }, a: 1 }),
    );
    assert.notEqual(AutoMovieCompiler.digest(-0), AutoMovieCompiler.digest(0));

    const slab = new Float64Array([99, 1.5, -0, 3.25, 88]);
    const slice = slab.subarray(1, 4);
    assert.equal(
      AutoMovieCompiler.digest(slice),
      AutoMovieCompiler.digest(new Float64Array([1.5, -0, 3.25])),
    );
    assert.notEqual(
      AutoMovieCompiler.digest(new Uint8Array([1, 2])),
      AutoMovieCompiler.digest(new Int8Array([1, 2])),
    );

    for (const invalid of [() => 1, Symbol("s"), { fn: () => {} }])
      assert.throws(() => AutoMovieCompiler.digest(invalid), TypeError);
    const cycle: Record<string, unknown> = {};
    cycle.self = cycle;
    assert.throws(() => AutoMovieCompiler.digest(cycle), TypeError);
  });

  test("encode and decode preserve canonical bytes across key order and offset views, isolate copies, and document damaged-byte handling", (): void => {
    const slab = new Float64Array([7, -0, 2.5, 9]);
    const sample = {
      b: slab.subarray(1, 3),
      a: new Map<unknown, unknown>([
        ["k", 42n],
        [1, null],
      ]),
      z: -0,
    };
    const reordered = {
      z: -0,
      a: new Map<unknown, unknown>([
        [1, null],
        ["k", 42n],
      ]),
      b: new Float64Array([-0, 2.5]),
    };

    const bytesA: Uint8Array = AutoMovieCompiler.encode(sample);
    const bytesB: Uint8Array = AutoMovieCompiler.encode(reordered);
    assert.deepEqual(bytesA, bytesB);

    // Caller mutation of the returned copy does not affect future encodes.
    const snapshot: Uint8Array = bytesA.slice();
    bytesA[0] = bytesA[0]! ^ 0xff;
    assert.deepEqual(AutoMovieCompiler.encode(sample), snapshot);

    // Round-trip through an offset Uint8Array view on a padded slab.
    const padded = new Uint8Array(snapshot.length + 11);
    padded.set(snapshot, 5);
    const decoded = AutoMovieCompiler.decode(
      padded.subarray(5, 5 + snapshot.length),
    ) as typeof sample;
    assert.ok(Object.is(decoded.z, -0));
    assert.ok(decoded.b instanceof Float64Array);
    assert.equal(decoded.b.length, 2);
    assert.ok(Object.is(decoded.b[0], -0));
    assert.equal(decoded.b[1], 2.5);
    assert.equal(decoded.a.get("k"), 42n);
    assert.equal(decoded.a.get(1), null);

    // Non-plain input is refused on encode.
    assert.throws(() => AutoMovieCompiler.encode(() => 1), TypeError);
    assert.throws(() => AutoMovieCompiler.encode(Symbol("x")), TypeError);

    // Truncated input at every prefix throws RangeError.
    for (let cut: number = 0; cut < snapshot.length; ++cut)
      assert.throws(() => AutoMovieCompiler.decode(snapshot.subarray(0, cut)), RangeError);

    // Trailing byte throws RangeError.
    const trailing = new Uint8Array(snapshot.length + 1);
    trailing.set(snapshot, 0);
    assert.throws(() => AutoMovieCompiler.decode(trailing), RangeError);

    // Unknown value tag throws TypeError.
    assert.throws(() => AutoMovieCompiler.decode(new Uint8Array([0xff])), TypeError);

    // Unknown buffer kind throws TypeError.
    const bufBytes: Uint8Array = AutoMovieCompiler.encode(new Uint8Array([1, 2]));
    const badBuf: Uint8Array = bufBytes.slice();
    // Flip a character inside the UTF-16 buffer kind name after tag(1)+len(8).
    badBuf[9] = badBuf[9]! ^ 0x01;
    assert.throws(() => AutoMovieCompiler.decode(badBuf), TypeError);

    // Unchecked bit flip inside a scalar payload decodes to the altered scalar (precondition: verify digest first).
    const numBytes: Uint8Array = AutoMovieCompiler.encode(1.5);
    const flipped: Uint8Array = numBytes.slice();
    flipped[flipped.length - 1] = flipped[flipped.length - 1]! ^ 0x80;
    assert.equal(AutoMovieCompiler.decode(flipped), -1.5);
  });

  test("jobAddress changes whenever name, input identity, sdkIdentity, or their order changes", (): void => {
    const base: string = AutoMovieCompiler.jobAddress("render", "input-a", "sdk-1");
    assert.equal(base, AutoMovieCompiler.jobAddress("render", "input-a", "sdk-1"));
    assert.notEqual(base, AutoMovieCompiler.jobAddress("bake", "input-a", "sdk-1"));
    assert.notEqual(base, AutoMovieCompiler.jobAddress("render", "input-b", "sdk-1"));
    assert.notEqual(base, AutoMovieCompiler.jobAddress("render", "input-a", "sdk-2"));
    assert.notEqual(base, AutoMovieCompiler.jobAddress("render", "sdk-1", "input-a"));
  });

  test("refresh covers reuse cases, copy isolation, build error findings, and empty-bundle refusal", async (): Promise<void> => {
    const payload = new Uint8Array([10, 20, 30]);
    const initial = await AutoMovieCompiler.refresh("id-1", async () => payload);
    assert.ok(initial.success);
    assert.ok(initial.value.bytes !== null);
    assert.notEqual(initial.value.bytes, payload);
    payload.fill(0);
    assert.deepEqual(initial.value.bytes, new Uint8Array([10, 20, 30]));

    // 1. Unchanged source identity skips build completely.
    let calls: number = 0;
    const sameIdentity = await AutoMovieCompiler.refresh(
      "id-1",
      async () => {
        ++calls;
        return payload;
      },
      initial.value,
    );
    assert.ok(sameIdentity.success);
    assert.equal(calls, 0);
    assert.equal(sameIdentity.value.bytes, null);
    assert.equal(sameIdentity.value.compilerDigest, initial.value.compilerDigest);

    // 2. Changed identity with identical bytes keeps compilerDigest and returns bytes: null.
    const sameBytes = await AutoMovieCompiler.refresh(
      "id-2",
      async () => new Uint8Array([10, 20, 30]),
      sameIdentity.value,
    );
    assert.ok(sameBytes.success);
    assert.equal(sameBytes.value.bytes, null);
    assert.equal(sameBytes.value.compilerDigest, initial.value.compilerDigest);

    // 3. Changed bytes reloads with a new digest and isolated copy.
    const revised = new Uint8Array([99, 20, 30]);
    const changed = await AutoMovieCompiler.refresh(
      "id-3",
      async () => revised,
      sameBytes.value,
    );
    assert.ok(changed.success);
    assert.ok(changed.value.bytes !== null);
    assert.notEqual(changed.value.compilerDigest, initial.value.compilerDigest);
    revised.fill(0);
    assert.deepEqual(changed.value.bytes, Uint8Array.of(99, 20, 30));
    assert.equal(initial.value.bytes[0], 10);

    // 4. Failed build returns a storage finding at $.bundle.
    const failed = await AutoMovieCompiler.refresh(
      "id-4",
      async () => {
        throw new Error("compiler build broke");
      },
      changed.value,
    );
    assert.ok(!failed.success);
    assert.equal(failed.value, null);
    assert.equal(failed.errors[0]?.kind, "storage");
    assert.deepEqual(failed.errors[0]?.segments, ["bundle"]);
    assert.equal(failed.errors[0]?.path, "$.bundle");

    // 5. Empty 0-byte bundle is refused with a storage finding at $.bundle.
    const empty = await AutoMovieCompiler.refresh(
      "id-5",
      async () => new Uint8Array(0),
      changed.value,
    );
    assert.ok(!empty.success);
    assert.equal(empty.value, null);
    assert.equal(empty.errors[0]?.kind, "storage");
    assert.deepEqual(empty.errors[0]?.segments, ["bundle"]);
    assert.equal(empty.errors[0]?.value, 0);
  });

  test("describe renders byte-offset segments from stored-motion refusals when path is empty", (): void => {
    const truncated = AutoMovieCompilerMotionLoading.load({
      bytes: new Uint8Array(12),
      identity: "program",
    });
    assert.ok(!truncated.success);
    assert.equal(truncated.errors[0]?.path, "");
    assert.deepEqual(truncated.errors[0]?.segments, ["bytes", 12]);
    const text: string = AutoMovieCompiler.describe(truncated.errors[0]!);
    assert.ok(text.includes("$.bytes[12]"), text);
  });

  test("audit handles empty lists, passing compilations, failed demands, and unsettled report.rounds", (): void => {
    assert.deepEqual(AutoMovieCompiler.audit([]), {
      type: "staging-audit",
      state: "passed",
      items: [],
    });

    const compiler = new AutoMovieCompiler();
    try {
      const barrier = createBarrierStaging();
      // Single-body jointed staging with all demands met -> audit passes.
      const passing: IAutoMovieStaging = {
        ...barrier,
        id: "audit-pass",
        bodies: [barrier.bodies[1]!],
      };
      const declaration = structuredClone(passing);
      assert.ok(compiler.replace([declaration]).success);
      const compiled = compiler.staging.compile({ staging: passing.id });
      assert.ok(compiled.success);
      assert.deepEqual(declaration, passing);
      const passedAudit = AutoMovieCompiler.audit([compiled]);
      assert.equal(passedAudit.state, "passed");

      // A required demand outside joint range fails audit.
      const failing: IAutoMovieStaging = {
        ...createBarrierStaging({ angle: 120 }),
        id: "audit-fail",
        bodies: [barrier.bodies[1]!],
      };
      assert.ok(compiler.replace([failing]).success);
      const failedCompile = compiler.staging.compile({ staging: failing.id });
      assert.ok(!failedCompile.success);
      const failedAudit = AutoMovieCompiler.audit([failedCompile]);
      assert.equal(failedAudit.state, "failed");
      assert.ok(failedCompile.value);
      assert.deepEqual(
        failedAudit.items.slice(0, failedCompile.errors.length).map(({ judged }) => judged),
        failedCompile.errors.map((entry) => ({ type: "finding", entry })),
      );

      // Exhausted meeting rounds in report.rounds MUST be judged unverified, never passed.
      const unsettledCompilation: IAutoMovieStagingCompilation = {
        ...compiled.value,
        report: {
          ...compiled.value.report,
          rounds: [
            {
              work: "meeting",
              bodies: ["barrier"],
              interval: { start: 0.5, end: 0.5 },
              rounds: 4,
              remains: { value: 0.02, unit: "m" },
            },
          ],
        },
      };
      const unsettledAudit = AutoMovieCompiler.audit([
        { success: true, value: unsettledCompilation },
      ]);
      assert.equal(unsettledAudit.state, "unverified");
      assert.ok(
        unsettledAudit.items.some(
          (item) =>
            item.state === "unverified" &&
            item.judged.type === "finding" &&
            item.judged.entry.kind === "undecided",
        ),
      );

      // An unrelated undecided warning must NOT suppress exhausted rounds; deduplication is 1-to-1 by the structured witness.
      const roundA = {
        work: "meeting" as const,
        bodies: ["barrier"],
        interval: { start: 0.2, end: 0.2 },
        rounds: 4,
        remains: { value: 0.01, unit: "m" as const },
      };
      const roundB = {
        work: "meeting" as const,
        bodies: ["barrier"],
        interval: { start: 0.8, end: 0.8 },
        rounds: 4,
        remains: { value: 0.03, unit: "m" as const },
      };
      const unrelatedUndecided = {
        ...finding(
          "undecided",
          ["statements", 0],
          [],
          null,
          "A settled goal",
          "An unrelated goal was undecided.",
          "Simplify it.",
        ),
        severity: "warning" as const,
      };
      const threeFindingAudit = AutoMovieCompiler.audit([
        {
          success: true,
          value: {
            ...compiled.value,
            report: { ...compiled.value.report, rounds: [roundA, roundB] },
          },
          warnings: [unrelatedUndecided],
        },
      ]);
      assert.equal(threeFindingAudit.state, "unverified");
      const undecidedItems = threeFindingAudit.items.filter(
        (item) => item.judged.type === "finding" && item.judged.entry.kind === "undecided",
      );
      assert.equal(undecidedItems.length, 3);

      // When one matching round finding is already present, only that matching round is deduplicated.
      const matchedRoundA = {
        ...finding(
          "undecided",
          ["bodies", 0],
          [],
          roundA.rounds,
          "All meeting rounds settled",
          "roundA stopped without a prose tag.",
          "Give more time.",
        ),
        severity: "warning" as const,
        termination: "exhausted" as const,
        witness: { task: 'round:meeting:["barrier"]', measured: 0.01, unit: "m", interval: { start: 0.2, end: 0.2 } },
      };
      const partial = {
        success: true as const,
        value: {
          ...compiled.value,
          report: { ...compiled.value.report, rounds: [roundA, roundB] },
        },
        warnings: [unrelatedUndecided, matchedRoundA],
      };
      const partialDedupAudit = AutoMovieCompiler.audit([partial]);
      assert.equal(
        partialDedupAudit.items.filter(
          (item) => item.judged.type === "finding" && item.judged.entry.kind === "undecided",
        ).length,
        3,
      );
      const batch = [failedCompile, partial, compiled] as const;
      const audit = AutoMovieCompiler.audit(batch);
      const copy = structuredClone({ batch, audit });
      compiler.close();
      assert.deepEqual(copy.batch, batch);
      assert.deepEqual(copy.audit, {
        type: "staging-audit",
        state: "failed",
        items: [...failedAudit.items, ...partialDedupAudit.items, ...passedAudit.items],
      });
      assert.deepEqual(AutoMovieCompiler.audit(copy.batch), copy.audit);
      const pending = copy.audit.items.filter(({ staging, state }) =>
        staging === passing.id && state === "unverified");
      assert.equal(pending.length, 3);
      assert.deepEqual(pending.slice(0, 2).map(({ judged }) => judged), [
        { type: "finding", entry: unrelatedUndecided },
        { type: "finding", entry: matchedRoundA },
      ]);
      const last = pending[2]!.judged;
      assert.ok(last.type === "finding" && last.entry.kind === "undecided");
      assert.equal(last.entry.termination, "exhausted");
      assert.deepEqual(last.entry.witness, { task: 'round:meeting:["barrier"]', measured: 0.03, unit: "m", interval: { start: 0.8, end: 0.8 } });

      const { motion } = copy.batch[2].value;
      assert.deepEqual(motion.interval, { start: 0, end: 10 });
      const clock = [
        { statement: { path: ["closed"], passes: [] }, second: 0 },
        { statement: { path: ["open"], passes: [] }, second: 2 },
        { statement: { path: ["late"], passes: [] }, second: 10 },
      ];
      assert.deepEqual(motion.instants, clock);
      assert.deepEqual(motion.events.filter(({ kind }) => kind === "instant")
        .map(({ statement, second }) => ({ statement, second })), clock);
      const original = AutoMovieKinematicsMotionPlaying.prepare({ motion: compiled.value.motion });
      const replay = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      assert.ok(original.success && replay.success);
      for (const { second } of clock)
        for (const side of ["left", "right"] as const) {
          const input = { second, side, rates: true };
          assert.deepEqual(replay.value.read(input), original.value.read(input));
        }
    } finally {
      compiler.close();
    }
  });

  test("createSharedStore refuses invalid capacities and charges real byte sizes for opaque shareable answers", (): void => {
    for (const bad of [-1, 1.5])
      assert.throws(
        () => AutoMovieCompiler.createSharedStore({ capacity: bad }),
        RangeError,
      );

    // An opaque shareable query returning a 4096-byte Float64Array must be charged >= 4096 bytes
    // (never flat 8 bytes!) and must be bounded by the store capacity.
    const smallStore = AutoMovieCompiler.createSharedStore({
      capacity: 1024,
      version: "opaque-bound",
    });
    const bigStore = AutoMovieCompiler.createSharedStore({
      capacity: 16384,
      version: "opaque-bound",
    });
    try {
      const makeQuery = (shared: ReturnType<typeof AutoMovieCompiler.createSharedStore>) => {
        let runs: number = 0;
        const db = createDatabase({ shared });
        const query = AutoMovieCompilerRecording.create({ registry: db }).record<
          number,
          { readonly buf: Float64Array },
          never
        >({
          name: "test.opaqueBuf",
          opaque: true,
          shareable: true,
          compute: (_context, n) => {
            ++runs;
            const buf = new Float64Array(512);
            buf[0] = n;
            return { success: true, value: { buf } };
          },
        });
        return { db, query, runs: () => runs };
      };

      // Exceeds 1024-byte budget -> not stored in smallStore (bytes stays 0, size stays 0).
      const a = makeQuery(smallStore);
      const resA = read(a.db, (c) => a.query(c, 1));
      assert.ok(resA.success);
      assert.equal(resA.value.buf[0], 1);
      assert.ok(a.db.memory().retained >= 4096);
      assert.equal(smallStore.size, 0);
      assert.equal(smallStore.bytes, 0);
      a.db.close();

      // Fits inside 16384-byte budget -> stored with real >= 4096 byte charge and reused across sessions!
      const b1 = makeQuery(bigStore);
      const resB1 = read(b1.db, (c) => b1.query(c, 7));
      assert.ok(resB1.success);
      assert.equal(resB1.value.buf[0], 7);
      assert.equal(bigStore.size, 1);
      assert.ok(bigStore.bytes >= 4096);
      b1.db.close();

      const b2 = makeQuery(bigStore);
      const resB2 = read(b2.db, (c) => b2.query(c, 7));
      assert.ok(resB2.success);
      assert.equal(resB2.value.buf[0], 7);
      assert.equal(b2.runs(), 0);
      b2.db.close();

      // What does not fit into the 16384 bytes any more is not stored, so bytes <= capacity.
      const b3 = makeQuery(bigStore);
      for (let i: number = 10; i < 18; ++i) {
        const res = read(b3.db, (c) => b3.query(c, i));
        assert.ok(res.success);
        assert.equal(res.value.buf[0], i);
      }
      assert.ok(bigStore.bytes <= bigStore.capacity);
      assert.ok(bigStore.size < 9);
      b3.db.close();
    } finally {
      smallStore.close();
      bigStore.close();
    }
  });

  test("opaque inspection charges custom own properties and rejects escaped handles on ArrayBuffers, TypedArrays, DataViews, and backing buffers", (): void => {
    const shared = AutoMovieCompiler.createSharedStore({
      capacity: 16384,
      version: "opaque-own-props",
    });
    const db = createDatabase({ shared });
    try {
      const records = AutoMovieCompilerRecording.create({ registry: db });
      const withExtra = records.record<string, unknown, never>({
        name: "test.opaqueBufferOwnProps",
        opaque: true,
        shareable: true,
        compute: (_context, variant) => {
          const payload = new Float64Array(512);
          if (variant === "arrayBuffer") {
            const tiny = new ArrayBuffer(1);
            Object.defineProperty(tiny, "extra", { value: payload, enumerable: true });
            return { success: true, value: tiny };
          }
          if (variant === "typedViewProp") {
            const view = new Uint8Array(1);
            Object.defineProperty(view, "extra", { value: payload, enumerable: true });
            return { success: true, value: view };
          }
          if (variant === "typedBackingProp") {
            const view = new Uint8Array(1);
            Object.defineProperty(view.buffer, "extra", { value: payload, enumerable: true });
            return { success: true, value: view };
          }
          const dv = new DataView(new ArrayBuffer(1));
          Object.defineProperty(dv.buffer, "extra", { value: payload, enumerable: true });
          return { success: true, value: dv };
        },
      });

      const beforeBytes: number = shared.bytes;
      for (const [index, variant] of [
        "arrayBuffer",
        "typedViewProp",
        "typedBackingProp",
        "dataViewBackingProp",
      ].entries()) {
        const beforeMem: number = db.memory().retained;
        const res = read(db, (c) => withExtra(c, variant));
        assert.ok(res.success, variant);
        assert.ok(
          db.memory().retained - beforeMem >= 4096,
          `${variant}: retained delta ${db.memory().retained - beforeMem}`,
        );
        assert.ok(
          shared.bytes - beforeBytes >= 4096 * (index + 1) || shared.size <= 3,
          `${variant}: shared bytes ${shared.bytes}`,
        );
      }

      const withLeak = records.record<string, unknown, never>({
        name: "test.opaqueBufferLeak",
        opaque: true,
        compute: (context, variant) => {
          if (variant === "arrayBuffer") {
            const tiny = new ArrayBuffer(1);
            Object.defineProperty(tiny, "leaked", { value: context });
            return { success: true, value: tiny };
          }
          if (variant === "typedViewProp") {
            const view = new Uint8Array(1);
            Object.defineProperty(view, "leaked", { value: context });
            return { success: true, value: view };
          }
          if (variant === "typedBackingProp") {
            const view = new Uint8Array(1);
            Object.defineProperty(view.buffer, "leaked", { value: context });
            return { success: true, value: view };
          }
          const dv = new DataView(new ArrayBuffer(1));
          Object.defineProperty(dv.buffer, "leaked", { value: context });
          return { success: true, value: dv };
        },
      });

      for (const variant of [
        "arrayBuffer",
        "typedViewProp",
        "typedBackingProp",
        "dataViewBackingProp",
      ])
        assert.throws(
          () => read(db, (c) => withLeak(c, variant)),
          /A query handle escaped its request/u,
          variant,
        );

      // Imp #1: shadowed `buffer`/`length` own properties and foreign-realm backing buffers cannot escape accounting or handle checks.
      const tightShared = AutoMovieCompiler.createSharedStore({
        capacity: 1024,
        version: "opaque-realm-shadow",
      });
      const tightDb = createDatabase({ shared: tightShared });
      try {
        const tightRecords = AutoMovieCompilerRecording.create({ registry: tightDb });
        const shadowedAndForeign = tightRecords.record<string, unknown, never>({
          name: "test.opaqueShadowAndRealm",
          opaque: true,
          shareable: true,
          compute: (_context, mode) => {
            if (mode === "shadowedBuffer") {
              const realBacking = new ArrayBuffer(4096);
              const view = new Uint8Array(realBacking, 0, 1);
              Object.defineProperty(view, "buffer", {
                value: new ArrayBuffer(1),
                configurable: true,
              });
              Object.defineProperty(view, "length", {
                value: 99999,
                configurable: true,
              });
              return { success: true, value: view };
            }
            const foreignBuffer = vm.runInNewContext("new ArrayBuffer(4096)") as ArrayBuffer;
            return { success: true, value: new Uint8Array(foreignBuffer, 0, 1) };
          },
        });
        for (const mode of ["shadowedBuffer", "foreignRealm"]) {
          const beforeMem: number = tightDb.memory().retained;
          const res = read(tightDb, (c) => shadowedAndForeign(c, mode));
          assert.ok(res.success, mode);
          assert.ok(
            tightDb.memory().retained - beforeMem >= 4096,
            `${mode}: retained delta ${tightDb.memory().retained - beforeMem}`,
          );
          // Exceeds 1024-byte shared capacity -> must NOT be admitted!
          assert.equal(tightShared.size, 0, mode);
          assert.equal(tightShared.bytes, 0, mode);
        }

        const foreignLeak = tightRecords.record<null, unknown, never>({
          name: "test.opaqueForeignLeak",
          opaque: true,
          compute: (context) => {
            const foreignBuffer = vm.runInNewContext("new ArrayBuffer(16)") as ArrayBuffer;
            Object.defineProperty(foreignBuffer, "leaked", { value: context });
            const view = new Uint8Array(foreignBuffer, 0, 1);
            Object.defineProperty(view, "buffer", { value: new ArrayBuffer(1) });
            return { success: true, value: view };
          },
        });
        assert.throws(
          () => read(tightDb, (c) => foreignLeak(c, null)),
          /A query handle escaped its request/u,
        );
      } finally {
        tightDb.close();
        tightShared.close();
      }

      // Imp #2: multi-MB primitive string input uses a bounded canonical key, and an oversized entry leaves previous entries untouched.
      const capShared = AutoMovieCompiler.createSharedStore({
        capacity: 512,
        version: "bounded-key",
      });
      let scalarRuns: number = 0;
      const capDb1 = createDatabase({ capacity: 0, shared: capShared });
      const capDb2 = createDatabase({ capacity: 0, shared: capShared });
      try {
        const makeQ = (target: typeof capDb1) =>
          target.register<string, unknown, never>({
            name: "test.boundedStringKey",
            execute: (_context, { input }) => {
              ++scalarRuns;
              if (input === "oversized-answer")
                return { success: true, value: new Uint8Array(2048) };
              return { success: true, value: input.length };
            },
          });
        const q1 = makeQ(capDb1);
        const q2 = makeQ(capDb2);
        const huge: string = "a".repeat(256 * 1024);
        const firstRes = read(capDb1, (c) => q1(c, { input: huge }));
        assert.ok(firstRes.success && firstRes.value === huge.length);
        assert.equal(capShared.size, 1);
        assert.ok(capShared.bytes <= 512);
        // Second session hits the bounded digest key with 0 recomputes!
        const beforeHit: number = scalarRuns;
        const hitRes = read(capDb2, (c) => q2(c, { input: huge }));
        assert.ok(hitRes.success && hitRes.value === huge.length);
        assert.equal(scalarRuns, beforeHit);

        // An oversized answer (> capacity) is rejected without evicting the existing cached entry!
        const overRes = read(capDb1, (c) => q1(c, { input: "oversized-answer" }));
        assert.ok(overRes.success);
        assert.equal(capShared.size, 1);
        const beforeStillHit: number = scalarRuns;
        const stillHit = read(capDb2, (c) => q2(c, { input: huge }));
        assert.ok(stillHit.success && stillHit.value === huge.length);
        assert.equal(scalarRuns, beforeStillHit);
      } finally {
        capDb1.close();
        capDb2.close();
        capShared.close();
      }
    } finally {
      db.close();
      shared.close();
    }
  });
});

describe("AutoMovieCompiler session lifetime and identity isolation", (): void => {
  test("closing an opened entry view isolates only that view while root and sibling views remain usable", async (): Promise<void> => {
    const compiler = new AutoMovieCompiler();
    try {
      assert.ok(compiler.add(box(1)).success);
      const sibling = compiler.open("sibling");
      assert.ok(sibling.add(box(3)).success);

      let capturedClosed: AutoMovieCompiler;
      {
        using scoped = compiler.open("scoped");
        capturedClosed = scoped;
        assert.ok(scoped.add(box(2)).success);
        const beforeClose = scoped.model.product("box", { type: "restExtent" });
        assert.ok(beforeClose.success);
      }

      // The closed entry view refuses edits, reads, pins and jobs with `stale`.
      const closedEdit = capturedClosed.update(box(4));
      assert.ok(!closedEdit.success && closedEdit.errors[0]?.kind === "stale");
      const closedReplace = capturedClosed.replace([]);
      assert.ok(!closedReplace.success && closedReplace.errors[0]?.kind === "stale");
      const closedRead = capturedClosed.model.product("box", { type: "restExtent" });
      assert.ok(!closedRead.success && closedRead.errors[0]?.kind === "stale");
      const closedPin = capturedClosed.pin();
      const closedPinRead = closedPin.model.product("box", { type: "restExtent" });
      assert.ok(!closedPinRead.success && closedPinRead.errors[0]?.kind === "stale");
      const memoryStore: IAutoMovieCompilerStorage = {
        read: async () => null,
        store: async () => true,
      };
      const closedJob = await capturedClosed.runJob({
        name: "job",
        identity: "id-1",
        sdkIdentity: "sdk-1",
        storage: memoryStore,
        maximumBytes: 1024,
        verify: () => null,
        run: async () => ({ identity: "id-1", bytes: new Uint8Array([1]) }),
      });
      assert.ok(!closedJob.success && closedJob.errors[0]?.kind === "stale");

      // Root and sibling views stay completely open and unaffected.
      const rootExtent = compiler.model.product("box", { type: "restExtent" });
      assert.ok(rootExtent.success);
      assert.equal(rootExtent.value.max.x - rootExtent.value.min.x, 1);
      const siblingExtent = sibling.model.product("box", { type: "restExtent" });
      assert.ok(siblingExtent.success);
      assert.equal(siblingExtent.value.max.x - siblingExtent.value.min.x, 3);
      assert.ok(sibling.update(box(5)).success);

      // Closing root closes the session and invalidates sibling as well.
      compiler.close();
      const afterRootClose = sibling.model.product("box", { type: "restExtent" });
      assert.ok(!afterRootClose.success && afterRootClose.errors[0]?.kind === "stale");
    } finally {
      compiler.close();
    }
  });

  test("bundle digest change invalidates pins, family views, opened views, and nested mid-transaction snapshots while prepared readers retain data", (): void => {
    let compilerDigest: string = "v1";
    const compiler = new AutoMovieCompiler({
      identity: (): IAutoMovieCompilerStorage.IIdentity => ({
        compilerDigest,
        productionDigest: "src",
        runtime: "node",
        platform: "win32",
        architecture: "x64",
      }),
    });
    const other = compiler.open("other");
    assert.ok(compiler.add(box(1)).success);
    assert.ok(other.add(box(2)).success);
    const pinned = compiler.pin();
    const compiledModel = compiler.model.compile("box");
    assert.ok(compiledModel.success);
    const prepared = compiler.model.prepare(compiledModel.value, {
      tables: ["extent"],
      sites: [],
    });
    assert.ok(prepared.success);

    // Flip compiler digest -> edits, pins, family views and opened entry views answer stale.
    compilerDigest = "v2";
    const staleEdit = compiler.update(box(3));
    assert.ok(!staleEdit.success && staleEdit.errors[0]?.kind === "stale");
    const stalePin = pinned.model.product("box", { type: "restExtent" });
    assert.ok(!stalePin.success && stalePin.errors[0]?.kind === "stale");
    const staleFamily = compiler.model.product("box", { type: "restExtent" });
    assert.ok(!staleFamily.success && staleFamily.errors[0]?.kind === "stale");
    const staleOpened = other.model.product("box", { type: "restExtent" });
    assert.ok(!staleOpened.success && staleOpened.errors[0]?.kind === "stale");

    // Already-prepared reader retains its data across bundle change.
    const extent = prepared.value.read({
      type: "extent",
      state: {},
      parts: null,
      along: { x: 1, y: 0, z: 0 },
    });
    assert.ok(extent.success);
    assert.equal(extent.value.max - extent.value.min, 1);

    // Mid-transaction bundle digest change noticed by a nested snapshot returns stale cleanly (never throws).
    let midDigest = "mid-v1";
    const midDb = createDatabase({
      identity: (): IAutoMovieCompilerStorage.IIdentity => ({
        compilerDigest: midDigest,
        productionDigest: "src",
        runtime: "node",
        platform: "win32",
        architecture: "x64",
      }),
    });
    assert.ok(midDb.submit("", [box(1)]).success);
    const outer = midDb.bind("", []);
    const inner = midDb.bind("", []);
    let nestedResult: ReturnType<typeof inner> | undefined;
    const interrupted = outer({}, () => {
      midDigest = "mid-v2";
      nestedResult = inner({}, () => ({ success: true, value: 1 }));
      return { success: true, value: 1 };
    });
    assert.ok(nestedResult !== undefined && !nestedResult.success);
    assert.equal(nestedResult.errors[0]?.kind, "stale");
    assert.ok(!interrupted.success && interrupted.errors[0]?.kind === "stale");
    midDb.close();
    compiler.close();
  });

  test("jointed staging edit-versus-fresh parity and barrier staging sanity", (): void => {
    const edited = new AutoMovieCompiler();
    const fresh = new AutoMovieCompiler();
    try {
      const base: IAutoMovieStaging = createBarrierStaging({ angle: 80 });
      assert.ok(edited.replace([base]).success);
      assert.ok(edited.staging.compile({ staging: base.id }).success);

      // Edit the jointed barrier's goal angle and compare against a completely fresh session.
      const revised: IAutoMovieStaging = createBarrierStaging({ angle: 30 });
      assert.ok(edited.replace([revised]).success);
      assert.ok(fresh.replace([revised]).success);

      const editedRes = edited.staging.compile({ staging: revised.id });
      const freshRes = fresh.staging.compile({ staging: revised.id });
      assert.equal(editedRes.success, freshRes.success);
      assert.ok(editedRes.success && freshRes.success);
      assert.equal(editedRes.value.motion.digest, freshRes.value.motion.digest);
      assert.deepEqual(editedRes.value.report.statements, freshRes.value.report.statements);
    } finally {
      edited.close();
      fresh.close();
    }
  });

  test("statelessFilm reads a retained schedule and events after close without registering queries", () => {
    using compiler = new AutoMovieCompiler();
    const filmData = stillFilm(100, 0);
    const play = filmData.entries[0]!;
    assert.ok(play.type === "play" && play.shot.type === "shot");
    assert.ok(compiler.add({
      ...filmData,
      entries: [{
        ...play,
        shot: { ...play.shot, events: [{
          id: "cue", kind: "arrival", subjects: ["ball"], at: { type: "second", seconds: 0.5 },
        }] },
        requiredEvents: ["cue", "missing"],
      }],
    }).success);
    const prepared = compiler.film.prepare("film");
    assert.ok(prepared.success);
    const reader = prepared.value;
    const expected = compiler.film.events(reader);
    assert.ok(expected.success);
    assert.deepEqual(expected.value.map(({ id, frame }) => [id, frame]), [["cue", 12]]);
    const required = [["error", "film.events", ["entries", 0, "requiredEvents", 1], "missing"]];
    for (const result of [prepared, compiler.film.prepare(reader), compiler.film.schedule(reader), expected])
      assert.deepEqual(result.warnings?.map((w) => [w.severity, w.producer, w.segments, w.value]), required);
    compiler.close();
    const registered: string[] = [];
    const set = Map.prototype.set;
    // Count actual registrations even if the static entry were to open its own short-lived session.
    try {
      Map.prototype.set = function <K, V>(this: Map<K, V>, key: K, value: V): Map<K, V> {
        if (typeof key === "string" && typeof value === "object" && value !== null
          && Object.hasOwn(value, "definition") && Object.hasOwn(value, "execute"))
          registered.push(key);
        return Reflect.apply(set, this, [key, value]);
      };
      const film = AutoMovieCompiler.statelessFilm();
      const schedule = film.schedule(reader);
      assert.ok(schedule.success);
      assert.equal(schedule.value.frames.length, 48);
      assert.equal(schedule.value.terminal, 2);
      assert.deepEqual(schedule.warnings?.map((w) => [w.severity, w.producer, w.segments, w.value]), required);
      assert.deepEqual(film.events(reader), expected);
      assert.deepEqual(film.schedule(reader), schedule);
      assert.equal(registered.length, 0);
      using live = new AutoMovieCompiler();
      assert.ok(live.film.clock.rate(24).success);
      assert.ok(registered.some((name) => name.startsWith("film.")));
    } finally {
      Map.prototype.set = set;
    }
  });

  test("statelessFilm and statelessMotion execute real independent operations without installing session families", (): void => {
    const film = AutoMovieCompiler.statelessFilm();
    const motion = AutoMovieCompiler.statelessMotion();
    assert.ok(Object.isFrozen(motion));
    assert.ok(Object.isFrozen(motion.audit.inspection));

    // Real Film clock calculation + invalid rate failure, independently verified.
    const rate = film.clock.rate(24);
    assert.ok(rate.success);
    const count = film.clock.frameCount(2, rate.value);
    assert.ok(count.success);
    assert.equal(count.value, 48);
    const badRate = film.clock.rate(0);
    assert.equal(badRate.success, false);
    assert.ok(badRate.errors.length > 0);

    // Real Motion continuity observation (passing step with exact 0.5 m distance, violation, + unsupported failure).
    const identityRot = { x: 0, y: 0, z: 0, w: 1 };
    const unitScale = { x: 1, y: 1, z: 1 };
    const okStep = motion.audit.inspection.continuity({
      kind: "step",
      path: "stateless.step",
      boundary: "continuous",
      before: { seconds: 0, transform: { translation: { x: 0, y: 0, z: 0 }, rotation: identityRot, scale: unitScale } },
      after: { seconds: 1, transform: { translation: { x: 0.5, y: 0, z: 0 }, rotation: identityRot, scale: unitScale } },
      maxDistance: 1.0,
    });
    assert.ok(okStep.success);
    assert.equal(okStep.value.type, "checked");
    if (okStep.value.type === "checked") {
      assert.equal(okStep.value.violations.length, 0);
      assert.equal(okStep.value.motion?.distance, 0.5);
    }

    const overStep = motion.audit.inspection.continuity({
      kind: "step",
      path: "stateless.step",
      boundary: "continuous",
      before: { seconds: 0, transform: { translation: { x: 0, y: 0, z: 0 }, rotation: identityRot, scale: unitScale } },
      after: { seconds: 1, transform: { translation: { x: 2.0, y: 0, z: 0 }, rotation: identityRot, scale: unitScale } },
      maxDistance: 1.0,
    });
    assert.ok(overStep.success && overStep.value.type === "checked");
    assert.equal(overStep.value.violations.length, 1);

    const unsupportedStep = motion.audit.inspection.continuity({
      kind: "step",
      path: "stateless.step",
      boundary: "unavailable",
    });
    assert.equal(unsupportedStep.success, false);
    assert.equal(unsupportedStep.value.type, "unsupported");
    assert.ok(unsupportedStep.errors.length > 0);

    // Confirm parity with a fresh compiler and zero unrelated family query installation.
    const compiler = new AutoMovieCompiler({ capacity: 0 });
    try {
      const queries = compiler["session"].database.store.queries;
      assert.equal(queries.size, 0);
      assert.deepEqual(
        okStep,
        compiler.motion.audit.inspection.continuity({
          kind: "step",
          path: "stateless.step",
          boundary: "continuous",
          before: { seconds: 0, transform: { translation: { x: 0, y: 0, z: 0 }, rotation: identityRot, scale: unitScale } },
          after: { seconds: 1, transform: { translation: { x: 0.5, y: 0, z: 0 }, rotation: identityRot, scale: unitScale } },
          maxDistance: 1.0,
        }),
      );
      // Motion reads no declarations and installs zero session queries.
      assert.equal(queries.size, 0);
      const compilerRate = compiler.film.clock.rate(24);
      assert.deepEqual(rate, compilerRate);
      assert.deepEqual(count, compiler.film.clock.frameCount(2, rate.value));
      // Accessing film installs only film queries, never model/staging/environment.
      assert.ok([...queries.keys()].every((name) => name.startsWith("film.")));
    } finally {
      compiler.close();
    }
  });

  test("film.attention contract preserves usable partial span fallback type beside impossible null refusals", (): void => {
    const film: Pick<IAutoMovieCompilerFilm, "attention"> = AutoMovieCompiler.statelessFilm();
    const readPartialSpans = (
      result: ReturnType<IAutoMovieCompilerFilm["attention"]>,
    ): readonly IAutoMovieCompilerFilm.IAttentionSpan[] | null =>
      result.success ? result.value : result.value;

    // Compile a real staging motion with a still body so attention runs on real geometry.
    const compiler = new AutoMovieCompiler({ capacity: 0 });
    try {
      const staging = createBarrierStaging({ angle: 0 });
      assert.ok(compiler.replace([staging]).success);
      const compiled = compiler.staging.motion({ staging: staging.id });
      assert.ok(compiled.success);
      const motion = compiled.value;

      // Exact contract typing (zero casts): failure branch admits `readonly IAttentionSpan[] | null`.
      const valid: IAutoMovieResult<
        readonly IAutoMovieCompilerFilm.IAttentionSpan[],
        IAutoMovieCompilerFinding,
        readonly IAutoMovieCompilerFilm.IAttentionSpan[] | null
      > = film.attention({
        motion,
        subjects: ["barrier"],
        interval: motion.interval,
        shortest: 0.5,
      });
      assert.equal(valid.success, true);
      if (valid.success) {
        assert.ok(valid.value.length > 0);
        assert.equal(valid.value[0]?.subject, "barrier");
        assert.equal(readPartialSpans(valid), valid.value);
      }

      // Impossible request (non-positive shortest) refuses with `value: null` and a located error.
      const impossibleShortest: ReturnType<IAutoMovieCompilerFilm["attention"]> = film.attention({
        motion,
        subjects: ["barrier"],
        interval: motion.interval,
        shortest: 0,
      });
      assert.equal(impossibleShortest.success, false);
      assert.equal(impossibleShortest.value, null);
      assert.equal(readPartialSpans(impossibleShortest), null);
      assert.ok(!impossibleShortest.success && impossibleShortest.errors.length > 0);

      // Impossible interval (shorter than `shortest`) refuses with `value: null`.
      const shortInterval: ReturnType<IAutoMovieCompilerFilm["attention"]> = film.attention({
        motion,
        subjects: ["barrier"],
        interval: { start: motion.interval.start, end: motion.interval.start + 0.1 },
        shortest: 0.5,
      });
      assert.equal(shortInterval.success, false);
      assert.equal(shortInterval.value, null);
      assert.ok(!shortInterval.success && shortInterval.errors.length > 0);

      // Verify a failed result carrying partial usable spans (non-empty or `[]`) satisfies the widened contract with zero casts.
      if (!impossibleShortest.success && valid.success) {
        const partialWithSpans: ReturnType<IAutoMovieCompilerFilm["attention"]> = {
          success: false,
          value: valid.value,
          errors: impossibleShortest.errors,
        };
        const partialEmpty: ReturnType<IAutoMovieCompilerFilm["attention"]> = {
          success: false,
          value: [],
          errors: impossibleShortest.errors,
        };
        assert.equal(readPartialSpans(partialWithSpans), valid.value);
        assert.deepEqual(readPartialSpans(partialEmpty), []);
      }
    } finally {
      compiler.close();
    }
  });
});

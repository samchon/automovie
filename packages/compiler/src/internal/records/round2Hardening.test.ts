import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerStorage,
  IAutoMovieDeclaration,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { createJobQueue } from "../job/createJobQueue";
import { createSession } from "../session/createSession";
import { productionServices } from "../session/productionServices";
import { box } from "../test/box";
import { createStorage } from "../test/createStorage";
import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import type { IBinding } from "./IBinding";
import { createDatabase } from "./createDatabase";
import { createSharedStore } from "./createSharedStore";
import { keepResult } from "./keepResult";
import { measureEdges } from "./measureEdges";
import { readArchive } from "./readArchive";
import { writeArchive } from "./writeArchive";

describe("Round 2 compiler hardening guards (P0 #1, #3, #4, #5; P1 #6-#9; P2 #11-#12)", (): void => {
  test("P0 #1: explicit site.local inside .with(A) + run({local:B}) preserves A overlay provenance instead of reading shadowed B", (): void => {
    const executes: string[] = [];
    const session = createSession(
      {
        observe(event) {
          if (event.type === "execute") executes.push(event.name);
        },
      },
      productionServices,
    );
    const widthOf = (model: IAutoMovieModelDeclaration): number => {
      const part = model.parts[0]!.shape;
      return part.type === "box" && typeof part.width === "number" ? part.width : -1;
    };
    try {
      const boxA = (): IAutoMovieModelDeclaration => box(2);
      const boxB = (w: number): IAutoMovieModelDeclaration => box(w);
      const boxC = (): IAutoMovieModelDeclaration => ({ ...box(11), id: "other" });

      const readWidth = session.database.register<string, number, never>({
        name: "r2.readWidth",
        execute(context, { input: id }) {
          const shape = context.member("model", id)?.field("parts")?.value?.[0]?.shape;
          const w = shape && shape.type === "box" && typeof shape.width === "number" ? shape.width : -1;
          return { success: true, value: w };
        },
      });

      const parent = session.database.register<
        { readonly explicit: IAutoMovieModelDeclaration },
        {
          readonly outer1: number;
          readonly innerDirect: number;
          readonly innerExtentWidth: number;
          readonly nameOnly: number;
          readonly outer2: number;
        },
        never
      >({
        name: "r2.parent",
        execute(context, { input: { explicit } }) {
          const outer1 = readWidth(context, { input: "box" }).value!;
          const innerDirectRes = context.request!.run({ local: explicit }, (innerCtx) =>
            readWidth(innerCtx, { input: "box" }),
          );
          assert.ok(innerDirectRes.success);
          const extentRes = context.request!.model.product(explicit, { type: "restExtent" });
          assert.ok(extentRes.success);
          const innerExtentWidth: number = extentRes.value.max.x - extentRes.value.min.x;
          const nameOnlyRes = context.request!.run({}, (sameCtx) =>
            readWidth(sameCtx, { input: "box" }),
          );
          assert.ok(nameOnlyRes.success);
          const outer2 = readWidth(context, { input: "box" }).value!;
          return {
            success: true,
            value: {
              outer1,
              innerDirect: innerDirectRes.value,
              innerExtentWidth,
              nameOnly: nameOnlyRes.value,
              outer2,
            },
          };
        },
      });

      const onlyExplicit = session.database.register<
        { readonly explicit: IAutoMovieModelDeclaration },
        number,
        never
      >({
        name: "r2.onlyExplicit",
        execute(context, { input: { explicit } }) {
          const res = context.request!.run({ local: explicit }, (innerCtx) =>
            readWidth(innerCtx, { input: "box" }),
          );
          assert.ok(res.success);
          return { success: true, value: res.value };
        },
      });

      const withA = session.open("").with(boxA());
      const res1 = withA.run({ local: boxB(7) }, (context) =>
        parent(context, { input: { explicit: boxA() } }),
      );
      assert.ok(res1.success);
      assert.deepEqual(
        [res1.value.outer1, res1.value.innerDirect, res1.value.outer2],
        [7, 2, 7],
      );
      assert.equal(res1.value.innerExtentWidth, 2);
      assert.equal(res1.value.nameOnly, 7);

      // Verify recorded inner overlay provenance on `onlyExplicit`:
      // changing outer `B` from 7 -> 9 must NOT re-execute an `A`-only parent!
      executes.splice(0);
      const e1 = withA.run({ local: boxB(7) }, (context) =>
        onlyExplicit(context, { input: { explicit: boxA() } }),
      );
      assert.ok(e1.success && e1.value === 2);
      assert.equal(executes.filter((n) => n === "r2.onlyExplicit").length, 1);

      // Verify the recorded edge in `onlyExplicit` actually carries `inner` ending in A's root key.
      const onlyRec = [...session.database.store.records.values()].find(
        (r) => r.query.name === "r2.onlyExplicit",
      );
      assert.ok(onlyRec !== undefined);
      assert.ok(
        onlyRec.edges.some(
          (edge) =>
            edge.inner.length > 0 &&
            edge.inner.at(-1)!.node.id === "box" &&
            widthOf(edge.inner.at(-1)!.node.data as unknown as IAutoMovieModelDeclaration) === 2,
        ),
      );

      // Outer B -> 9 leaves `onlyExplicit` reused (still 1 execute).
      const e2 = withA.run({ local: boxB(9) }, (context) =>
        onlyExplicit(context, { input: { explicit: boxA() } }),
      );
      assert.ok(e2.success && e2.value === 2);
      assert.equal(executes.filter((n) => n === "r2.onlyExplicit").length, 1);

      // Changing explicit input to box(4) gives 1 further execute returning 4.
      const e3 = withA.run({ local: boxB(9) }, (context) =>
        onlyExplicit(context, { input: { explicit: box(4) } }),
      );
      assert.ok(e3.success && e3.value === 4);
      assert.equal(executes.filter((n) => n === "r2.onlyExplicit").length, 2);

      // Nested `.with(A).with(C)` keeps both C and explicit A isolated from B.
      const nested = withA.with(boxC());
      const nestedRes = nested.run({ local: boxB(7) }, (context) => {
        const otherW = readWidth(context, { input: "other" }).value!;
        const innerA = context.request!.run({ local: boxA() }, (c) =>
          readWidth(c, { input: "box" }),
        );
        assert.ok(innerA.success);
        return { success: true, value: [otherW, innerA.value] as const };
      });
      assert.ok(nestedRes.success);
      assert.deepEqual(nestedRes.value, [11, 2]);
    } finally {
      session.database.close();
    }
  });

  test("P0 #3: projected-key queries detach mutable plain results & diagnostics before keep/freeze/share, and opaque checks reject function/array/Map own handles", (): void => {
    const shared = createSharedStore({ version: "r2-p0-3", capacity: 1024 * 1024 });
    const dbA = createDatabase({ shared });
    const dbB = createDatabase({ shared });
    try {
      const registerEcho = (db: typeof dbA, frozen: boolean) =>
        db.register<
          {
            readonly payload: { n: string };
            readonly map: Map<string, { v: number }>;
            readonly arr: number[];
          },
          {
            readonly payload: { n: string };
            readonly map: Map<string, { v: number }>;
            readonly arr: number[];
          },
          never
        >({
          name: frozen ? "r2.projFrozen" : "r2.projPlain",
          frozen,
          key: ({ payload }) => ({ n: payload.n }),
          execute: (_context, { input }) => ({
            success: true,
            value: { payload: input.payload, map: input.map, arr: input.arr },
          }),
        });

      const echoPlainA = registerEcho(dbA, false);
      const echoPlainB = registerEcho(dbB, false);
      const echoFrozenA = registerEcho(dbA, true);

      const probeDigest = dbA.register<
        { readonly payload: { n: string }; readonly map: Map<string, { v: number }>; readonly arr: number[] },
        { readonly digest: string; readonly size: number },
        never
      >({
        name: "r2.probeDigest",
        key: ({ payload }) => ({ n: payload.n }),
        execute: (context, { input }) => {
          const inner = echoPlainA(context, { input });
          assert.ok(inner.success);
          return {
            success: true,
            value: {
              digest: context.digest(inner.value),
              size: context.size(inner.value),
            },
          };
        },
      });

      const callerPayload = { n: "x" };
      const callerMap = new Map<string, { v: number }>([["b", { v: 2 }], ["a", { v: 1 }]]);
      const callerArr = [1, 2];

      const before = read(dbA, (context) =>
        probeDigest(context, { input: { payload: callerPayload, map: callerMap, arr: callerArr } }),
      );
      assert.ok(before.success);
      const expectedDigest = AutoMovieGeometryPlainContentOperations.digestPlainContent({
        payload: { n: "x" },
        map: new Map([["a", { v: 1 }], ["b", { v: 2 }]]),
        arr: [1, 2],
      });
      const expectedSize = AutoMovieGeometryPlainContentOperations.encodePlainContent({
        payload: { n: "x" },
        map: new Map([["a", { v: 1 }], ["b", { v: 2 }]]),
        arr: [1, 2],
      }).bytes.length;
      assert.equal(before.value.digest, expectedDigest);
      assert.equal(before.value.size, expectedSize);

      // Mutate caller's own containers after caching.
      callerPayload.n = "longer-mutated";
      callerMap.get("a")!.v = 999;
      callerMap.set("c", { v: 3 });
      callerArr.push(999);

      // Fresh lookup with `{ n: "x" }` in dbA and shared dbB must see original detached value + canonical digest/size.
      const freshInput = { payload: { n: "x" }, map: new Map<string, { v: number }>(), arr: [] as number[] };
      const hitA = read(dbA, (context) => echoPlainA(context, { input: freshInput }));
      const hitB = read(dbB, (context) => echoPlainB(context, { input: freshInput }));
      assert.ok(hitA.success && hitB.success);
      assert.equal(hitA.value.payload.n, "x");
      assert.equal(hitA.value.map.get("a")?.v, 1);
      assert.equal(hitA.value.map.has("c"), false);
      assert.deepEqual(hitA.value.arr, [1, 2]);
      assert.deepEqual(hitB.value, hitA.value);

      // `frozen: true` projected query must detach before freezing so the caller's object stays mutable!
      const callerForFrozen = { n: "y" };
      const frozenRes = read(dbA, (context) =>
        echoFrozenA(context, { input: { payload: callerForFrozen, map: new Map(), arr: [5] } }),
      );
      assert.ok(frozenRes.success);
      assert.equal(Object.isFrozen(callerForFrozen), false);
      callerForFrozen.n = "mutated-by-caller";
      const frozenRepeat = read(dbA, (context) =>
        echoFrozenA(context, { input: { payload: { n: "y" }, map: new Map(), arr: [] } }),
      );
      assert.ok(frozenRepeat.success);
      assert.equal(frozenRepeat.value.payload.n, "y");

      // Opaque handle escape bypasses: function-valued object, non-enumerable own property on Array, own property on Map.
      const fnLeak = dbA.register<number, () => number, never>({
        name: "r2.opaqueFnLeak",
        opaque: true,
        shareable: true,
        execute: (context) => ({
          success: true,
          value: Object.assign(() => 0, { owner: context }),
        }),
      });
      const arrLeak = dbA.register<number, readonly number[], never>({
        name: "r2.opaqueArrLeak",
        opaque: true,
        shareable: true,
        execute: (context) => {
          const arr: number[] = [1];
          Object.defineProperty(arr, "hidden", { value: context, enumerable: false });
          return { success: true, value: arr };
        },
      });
      const mapLeak = dbA.register<number, Map<string, number>, never>({
        name: "r2.opaqueMapLeak",
        opaque: true,
        shareable: true,
        execute: (context) => {
          const m = new Map<string, number>([["a", 1]]);
          Object.defineProperty(m, "owner", { value: context, enumerable: false });
          return { success: true, value: m };
        },
      });
      const sizeBeforeLeaks: number = shared.size;
      assert.throws(() => read(dbA, (context) => fnLeak(context, { input: 1 })), /escaped/);
      assert.throws(() => read(dbA, (context) => arrLeak(context, { input: 1 })), /escaped/);
      assert.throws(() => read(dbA, (context) => mapLeak(context, { input: 1 })), /escaped/);
      assert.equal(shared.size, sizeBeforeLeaks);
    } finally {
      dbA.close();
      dbB.close();
      shared.close();
    }
  });

  test("P0 #4: overlay-dependent unscoped index reads never restore stale archive values in either order or across model/supplied-model swap", async (): Promise<void> => {
    const runArchiveCase = async (innerFirst: boolean): Promise<void> => {
      const storage = createStorage();
      const openProc = (decls: readonly ReturnType<typeof sequence>[]) => {
        const db = createDatabase();
        assert.ok(db.submit("", decls).success);
        const binding: IBinding = db.bind("", []);
        const runs: number[] = [];
        const calc = query(db, "overlayIndex", (context) => {
          runs.push(1);
          const readInner = (): number => {
            const inner = binding({ local: sequence("c", "1") }, (seen) => ({
              success: true,
              value: seen.index("sequence").length,
            }));
            assert.ok(inner.success);
            return inner.value;
          };
          const readOuter = (): number => context.index("sequence").length;
          const innerCount = innerFirst ? readInner() : 0;
          const outerCount = readOuter();
          const finalInner = innerFirst ? innerCount : readInner();
          return 10 * finalInner + outerCount;
        });
        return {
          db,
          runs,
          keep: () =>
            keepResult({
              store: db.store,
              entry: "",
              segments: [],
              look: () => db.snapshot("") ?? null,
              storage,
              identity: () => ({
                productionDigest: "p",
                compilerDigest: "r2-p0-4",
                runtime: "r",
                platform: "p",
                architecture: "a",
              }),
              request: {
                key: "overlayIndex",
                run: () => ({ success: true, value: read(db, (ctx) => calc(ctx, "")) }),
              },
            }),
        };
      };

      const p1 = openProc([sequence("a", "1")]);
      const r1 = await p1.keep();
      assert.ok(r1.success);
      assert.equal(r1.value.value, 21);
      p1.db.close();

      // Fresh process submits `[a, c]`: MUST return 22 (NEVER stale 21!).
      const p2 = openProc([sequence("a", "1"), sequence("c", "1")]);
      const r2 = await p2.keep();
      assert.ok(r2.success);
      assert.equal(r2.value.value, 22);
      p2.db.close();

      // Fresh process with `[a]` again returns 21.
      const p3 = openProc([sequence("a", "1")]);
      const r3 = await p3.keep();
      assert.ok(r3.success);
      assert.equal(r3.value.value, 21);
      p3.db.close();
    };

    await runArchiveCase(true);
    await runArchiveCase(false);
  });

  test("P0 #5: besideOf and request.aside frame unit and version unambiguously against delimiter collisions", (): void => {
    const db = createDatabase();
    const ran: string[] = [];
    try {
      const echo = db.register<string, string, never>({
        name: "r2.besideFrame",
        identity: (input) => (input === "c" ? "a|string:b" : "a"),
        execute: (_context, { input }) => {
          ran.push(input);
          return { success: true, value: input };
        },
      });

      // Request 1: ask "seed" then "b|string:c" under identity "a".
      const req1 = read(db, (context) => [
        echo(context, { input: "seed" }).value,
        echo(context, { input: "b|string:c" }).value,
      ]);
      assert.deepEqual(req1, ["seed", "b|string:c"]);

      // Request 2: ask "c" (identity "a|string:b") — must NOT alias "b|string:c" from beside!
      const req2 = read(db, (context) => echo(context, { input: "c" }).value);
      assert.equal(req2, "c");
      assert.deepEqual(ran, ["seed", "b|string:c", "c"]);

      // Repeats return exact values with 0 additional executions.
      const req3 = read(db, (context) => [
        echo(context, { input: "c" }).value,
        echo(context, { input: "b|string:c" }).value,
      ]);
      assert.deepEqual(req3, ["c", "b|string:c"]);
      assert.deepEqual(ran, ["seed", "b|string:c", "c"]);
    } finally {
      db.close();
    }
  });

  test("P1 #6: sparse archive arrays and invalid findings (errors:[null], warnings:[null], nested causes:[null]) trigger rebuild and repair without throwing or orphaning", async (): Promise<void> => {
    const storage = createStorage();
    const makeProc = () => {
      const db = createDatabase();
      assert.ok(db.submit("", [sequence("a", "7")]).success);
      const runs: number[] = [];
      const q = query(db, "val", (ctx) => {
        runs.push(1);
        return Number(ctx.member("sequence", "a")?.field("name")?.value ?? "0");
      });
      return {
        db,
        runs,
        keep: (s: IAutoMovieCompilerStorage) =>
          keepResult({
            store: db.store,
            entry: "",
            segments: [],
            look: () => db.snapshot("") ?? null,
            storage: s,
            identity: () => ({
              productionDigest: "p",
              compilerDigest: "r2-p1-6",
              runtime: "r",
              platform: "p",
              architecture: "a",
            }),
            request: {
              key: "val",
              run: () => ({ success: true, value: read(db, (c) => q(c, "")) }),
            },
          }),
      };
    };

    const seed = makeProc();
    const seeded = await seed.keep(storage);
    assert.ok(seeded.success && seeded.value.type === "rebuilt");
    const [address, entry] = [...storage.objects.entries()][0]!;
    const [validRow] = readArchive(entry.bytes);
    assert.ok(validRow !== undefined);
    seed.db.close();

    const sparseRows = new Array(1);
    const sparseReads = new Array(1);
    const badPayloads: readonly Uint8Array[] = [
      writeArchive(sparseRows as unknown as readonly typeof validRow[]),
      writeArchive([{ ...validRow, reads: sparseReads as unknown as typeof validRow.reads }]),
      writeArchive([{ ...validRow, answer: AutoMovieGeometryPlainContentOperations.encodePlainContent({ success: false, value: null, errors: [null] }).bytes }]),
      writeArchive([{ ...validRow, answer: AutoMovieGeometryPlainContentOperations.encodePlainContent({ success: true, value: 7, warnings: [null] }).bytes }]),
      writeArchive([{
        ...validRow,
        answer: AutoMovieGeometryPlainContentOperations.encodePlainContent({
          success: false,
          value: null,
          errors: [{
            domain: "compiler",
            producer: "t",
            kind: "k",
            severity: "error",
            reason: "r",
            expected: "e",
            fix: "f",
            segments: [],
            causes: [null],
          }],
        }).bytes,
      }]),
    ];

    for (const bad of badPayloads) {
      const s = createStorage();
      s.objects.set(address, { ...entry, bytes: bad, size: bad.length });
      const repair = makeProc();
      const res = await repair.keep(s);
      assert.ok(res.success && res.value.type === "rebuilt" && res.value.value === 7);
      assert.equal(repair.runs.length, 1);
      assert.equal(repair.db.store.archive, undefined);
      assert.equal(
        [...repair.db.store.records.values()].some((r) => r.serial === 0),
        false,
      );
      repair.db.close();

      // Next fresh process restores cleanly from repaired storage with 0 runs.
      const check = makeProc();
      const restored = await check.keep(s);
      assert.ok(restored.success && restored.value.type === "restored" && restored.value.value === 7);
      assert.equal(check.runs.length, 0);
      check.db.close();
    }
  });

  test("P1 #6 (#8732): contradictory archive answer envelopes, swapped severities, missing relative fields, and warm unvalidated rows trigger storage warning, rebuild, and clean zero-run restore", async (): Promise<void> => {
    const storage = createStorage();
    const makeProc = () => {
      const db = createDatabase();
      assert.ok(db.submit("", [sequence("a", "7")]).success);
      const runs: number[] = [];
      const q = query(db, "val", (ctx) => {
        runs.push(1);
        return Number(ctx.member("sequence", "a")?.field("name")?.value ?? "0");
      });
      return {
        db,
        runs,
        warm: () => read(db, (c) => q(c, "")),
        keep: (s: IAutoMovieCompilerStorage) =>
          keepResult({
            store: db.store,
            entry: "",
            segments: [],
            look: () => db.snapshot("") ?? null,
            storage: s,
            identity: () => ({
              productionDigest: "p",
              compilerDigest: "r2-p1-6-8732",
              runtime: "r",
              platform: "p",
              architecture: "a",
            }),
            request: {
              key: "val",
              run: () => ({ success: true, value: read(db, (c) => q(c, "")) }),
            },
          }),
      };
    };

    const seed = makeProc();
    const seeded = await seed.keep(storage);
    assert.ok(seeded.success && seeded.value.type === "rebuilt");
    const [address, entry] = [...storage.objects.entries()][0]!;
    const [validRow] = readArchive(entry.bytes);
    assert.ok(validRow !== undefined);
    seed.db.close();

    const validFinding = (severity: "error" | "warning") => ({
      domain: "compiler",
      producer: "t",
      kind: "range",
      severity,
      path: "",
      segments: [],
      sources: [],
      iterations: [],
      value: null,
      expected: "e",
      reason: "r",
      fix: "f",
    });

    const malformedAnswers: readonly unknown[] = [
      {
        success: true,
        value: 7,
        warnings: [{ ...validFinding("warning"), via: [{ segments: ["copy"], sourcePath: ["entries", null] }] }],
      },
      // success: true with errors
      { success: true, value: 7, errors: [validFinding("error")] },
      { success: true, value: 7, errors: [] },
      // success: false with empty errors
      { success: false, value: 7, errors: [] },
      // swapped severities
      { success: false, value: 7, errors: [validFinding("warning")] },
      { success: true, value: 7, warnings: [validFinding("error")] },
      // missing finding.value
      {
        success: false,
        value: 7,
        errors: [(() => { const { value: _, ...rest } = validFinding("error"); return rest; })()],
      },
      // arbitrary domain
      {
        success: false,
        value: 7,
        errors: [{ ...validFinding("error"), domain: "unknown" }],
      },
      // absent required relative fields (path/sources/iterations)
      {
        success: false,
        value: 7,
        errors: [(() => { const { path: _p, sources: _s, iterations: _i, ...rest } = validFinding("error"); return rest; })()],
      },
    ];

    for (const badAnswer of malformedAnswers) {
      const badBytes = writeArchive([
        { ...validRow, answer: AutoMovieGeometryPlainContentOperations.encodePlainContent(badAnswer).bytes },
      ]);

      // 1. Cold session refuses malformed row, warns once, rebuilds once, repairs storage, and restores cleanly at 0 runs.
      const sCold = createStorage();
      sCold.objects.set(address, { ...entry, bytes: badBytes, size: badBytes.length });
      const repair = makeProc();
      const res = await repair.keep(sCold);
      assert.ok(res.success && res.value.type === "rebuilt" && res.value.value === 7);
      assert.equal(repair.runs.length, 1);
      assert.deepEqual(res.warnings?.map(({ kind, severity }) => [kind, severity]), [["storage", "warning"]]);
      repair.db.close();

      const verifyCold = makeProc();
      const restored = await verifyCold.keep(sCold);
      assert.ok(restored.success && restored.value.type === "restored" && restored.value.value === 7);
      assert.equal(verifyCold.runs.length, 0);
      assert.deepEqual(restored.warnings ?? [], []);
      verifyCold.db.close();
    }

    // 2. Warm session (in-memory hit bypassing restoreAnswer) must NOT mark malformed stored bytes as restored.
    const badWarmBytes = writeArchive([
      {
        ...validRow,
        answer: AutoMovieGeometryPlainContentOperations.encodePlainContent({ success: true, value: 7, warnings: [validFinding("error")] }).bytes,
      },
    ]);
    const sWarm = createStorage();
    sWarm.objects.set(address, { ...entry, bytes: badWarmBytes, size: badWarmBytes.length });
    const warmProc = makeProc();
    assert.equal(warmProc.warm(), 7);
    assert.equal(warmProc.runs.length, 1);
    const warmKept = await warmProc.keep(sWarm);
    assert.ok(warmKept.success && warmKept.value.type === "rebuilt" && warmKept.value.value === 7);
    assert.equal(warmProc.runs.length, 1);
    assert.deepEqual(warmKept.warnings?.map(({ kind, severity }) => [kind, severity]), [["storage", "warning"]]);
    warmProc.db.close();

    const afterWarmRepair = makeProc();
    const afterWarmRestored = await afterWarmRepair.keep(sWarm);
    assert.ok(afterWarmRestored.success && afterWarmRestored.value.type === "restored" && afterWarmRestored.value.value === 7);
    assert.equal(afterWarmRepair.runs.length, 0);
    assert.deepEqual(afterWarmRestored.warnings ?? [], []);
    afterWarmRepair.db.close();
  });

  test("P1 #7: separating value owners from diagnostic metadata prevents invariant parent from retaining released child warning bytes, and evicts cleanly to zero before close", (): void => {
    const measureSurviving = (warningChars: number): number => {
      const db = createDatabase({ capacity: Infinity });
      try {
        const child = db.register<number, { readonly x: number }, "warn">({
          name: "r2.childWarn",
          execute: (_context, { input }) => ({
            success: true,
            value: { x: input },
            ...(warningChars > 0
              ? {
                  warnings: [{
                    domain: "compiler",
                    producer: "r2.childWarn",
                    kind: "warn",
                    severity: "warning",
                    segments: [],
                    path: "",
                    sources: [],
                    iterations: [],
                    value: null,
                    expected: "",
                    reason: "w".repeat(warningChars),
                    fix: "",
                  }],
                }
              : {}),
          }),
        });
        const parent = db.register<number, { readonly x: number }, never>({
          name: "r2.parentNoWarn",
          execute: (context, { input }) => {
            const c = child(context, { input });
            assert.ok(c.success);
            return { success: true, value: c.value };
          },
        });
        const out = read(db, (context) => parent(context, { input: 1 }));
        assert.ok(out.success && out.value.x === 1);
        // Simulate releasing child while parent survives by checking parent's own retained bytes alone.
        const parentRec = [...db.store.records.values()].find((r) => r.query.name === "r2.parentNoWarn")!;
        assert.ok(parentRec !== undefined);
        let parentAnswerBytes: number = 0;
        for (const bytes of parentRec.owners.answer.values()) parentAnswerBytes += bytes;
        return parentAnswerBytes;
      } finally {
        db.close();
      }
    };

    const bytesK0: number = measureSurviving(0);
    const bytesK500: number = measureSurviving(500);
    assert.equal(bytesK500, bytesK0);

    // Zero-capacity complete eviction before close leaves store completely zeroed.
    const zeroDb = createDatabase({ capacity: 0 });
    try {
      const q = zeroDb.register<number, { readonly x: number }, never>({
        name: "r2.evictZero",
        execute: (_context, { input }) => ({ success: true, value: { x: input } }),
      });
      assert.ok(read(zeroDb, (context) => q(context, { input: 1 })).success);
      assert.equal(zeroDb.store.bytes, 0);
      assert.equal(zeroDb.store.charges.size, 0);
      assert.equal(zeroDb.store.records.size, 0);
      assert.equal(zeroDb.store.beside.size, 0);
    } finally {
      zeroDb.close();
    }
  });

  test("P1 #8 & #9: exact 260-byte top-level value edge charge, single encode for size->digest and digest->size, and live inline reuse with unrelated bound roots", (): void => {
    const db = createDatabase({});
    try {
      const m = box(2);
      assert.ok(db.submit("", [m]).success);
      const readParts = query(db, "r2.readParts", (context) =>
        context.member("model", "box")?.field("parts")?.value.length ?? 0,
      );
      assert.equal(read(db, (context) => readParts(context, "")), 1);
      const rec = [...db.store.records.values()].find((r) => r.query.name === "r2.readParts")!;
      const partsEdge = rec.edges.find((e) => e.type === "input" && e.mode === "value" && e.path[0] === "parts")!;
      assert.ok(partsEdge !== undefined && partsEdge.type === "input");
      // Exact arithmetic for collection "5:model" (7), id "box" (3), digest (71), path ["parts"] (8 + 2*5):
      // An input edge has ten fields: six of a read, its type, inner, field and durability.
      // 80 + 2 * (7 + 3 + 71) + 8 + 10 = 260 bytes both before and after forcing `partsEdge.digest`!
      assert.equal(measureEdges([partsEdge]), 260);
      assert.equal(partsEdge.digest?.length, 71);
      assert.equal(measureEdges([partsEdge]), 260);

      // P1 #9: `size -> digest` AND `digest -> size` each traverse the kept object ONLY ONCE!
      const checkOrder = (sizeFirst: boolean): void => {
        let getterReads: number = 0;
        const makeTracked = db.register<string, { readonly v: number }, never>({
          name: `r2.tracked.${sizeFirst ? "s2d" : "d2s"}`,
          execute: () => {
            const obj = {};
            Object.defineProperty(obj, "v", {
              enumerable: true,
              configurable: true,
              get() {
                ++getterReads;
                return 42;
              },
            });
            return { success: true, value: obj as { readonly v: number } };
          },
        });
        const inspect = db.register<string, readonly [number, string], never>({
          name: `r2.inspect.${sizeFirst ? "s2d" : "d2s"}`,
          execute: (context, { input }) => {
            const kept = makeTracked(context, { input });
            assert.ok(kept.success);
            // Ownership snapshots the source getter. Observe the encoder's
            // own field walk on that exact snapshot in either query order.
            assert.equal(getterReads, 1);
            assert.equal(Object.getOwnPropertyDescriptor(kept.value, "v")?.value, 42);
            const keys = vi.spyOn(Object, "keys");
            const walks = () => keys.mock.calls.filter(([item]) => item === kept.value).length;
            try {
              const first = sizeFirst ? context.size(kept.value) : context.digest(kept.value);
              assert.equal(walks(), 1);
              const s1 = typeof first === "number" ? first : context.size(kept.value);
              const d1 = typeof first === "string" ? first : context.digest(kept.value);
              assert.equal(walks(), 1);
              const again = sizeFirst ? context.size(kept.value) : context.digest(kept.value);
              const s2 = typeof again === "number" ? again : context.size(kept.value);
              const d2 = typeof again === "string" ? again : context.digest(kept.value);
              assert.equal(walks(), 1);
              assert.equal(getterReads, 1);
              assert.equal(s1, s2);
              assert.equal(d1, d2);
              return { success: true, value: [s1, d1] as const };
            } finally {
              keys.mockRestore();
            }
          },
        });
        const out = read(db, (context) => inspect(context, { input: "k" }));
        assert.ok(out.success);
        assert.deepEqual(out.value, [AutoMovieGeometryPlainContentOperations.encodePlainContent({ v: 42 }).bytes.length, AutoMovieGeometryPlainContentOperations.digestPlainContent({ v: 42 })]);
        assert.equal(getterReads, 1);
      };
      checkOrder(true);
      checkOrder(false);

      // P1 #9: `matchLocalRoot` reuses live overlay `IRoot` identity even with unrelated bound roots!
      const withUnrelated = db.bind("", [sequence("unrelated-bound", "u")]);
      const inlineOnly = (): IAutoMovieModelDeclaration => ({ ...box(5), id: "inline-with-bound" });
      let chainRoot1: object | undefined;
      let chainRoot2: object | undefined;
      assert.ok(
        withUnrelated({ local: inlineOnly() }, (context) => {
          chainRoot1 = db.seen(context).chain.at(-1);
          return { success: true, value: true };
        }).success,
      );
      assert.ok(
        withUnrelated({ local: inlineOnly() }, (context) => {
          chainRoot2 = db.seen(context).chain.at(-1);
          return { success: true, value: true };
        }).success,
      );
      assert.ok(chainRoot1 !== undefined);
      assert.equal(chainRoot2, chainRoot1);
    } finally {
      db.close();
    }
  });

  test("P2 #11 & #12: Map key-to-location swap, createJobQueue close during async verify, cross-entry workOf attribution, and lazy family installation / codeVersion partitioning", async (): Promise<void> => {
    // 1. P2 #11: Map key-to-location swap `[a@1, b@2]` -> `[b@1, a@2]` preserves distinct locations per key.
    const loc1: IAutoMovieCompilerLocation = { file: "map.ts", line: 1, column: 1 };
    const loc2: IAutoMovieCompilerLocation = { file: "map.ts", line: 2, column: 1 };
    const makeMapDecl = (swap: boolean): IAutoMovieDeclaration => ({
      ...sequence("mapped", "m"),
      entries: swap
        ? new Map([
            ["b", { x: 1, location: loc1 }],
            ["a", { x: 1, location: loc2 }],
          ])
        : new Map([
            ["a", { x: 1, location: loc1 }],
            ["b", { x: 1, location: loc2 }],
          ]),
    } as unknown as IAutoMovieDeclaration);
    const dbMap = createDatabase();
    const dbFresh = createDatabase();
    try {
      assert.ok(dbMap.submit("", [makeMapDecl(false)]).success);
      assert.ok(dbMap.submit("", [makeMapDecl(true)]).success);
      assert.ok(dbFresh.submit("", [makeMapDecl(true)]).success);
      const warmRoot = dbMap.snapshot("")!.roots.values().next().value!;
      const freshRoot = dbFresh.snapshot("")!.roots.values().next().value!;
      const warmEntries = warmRoot.node.data.entries as Map<string, object>;
      const freshEntries = freshRoot.node.data.entries as Map<string, object>;
      assert.deepEqual(warmRoot.locations.get(warmEntries.get("a")!), loc2);
      assert.deepEqual(warmRoot.locations.get(warmEntries.get("b")!), loc1);
      assert.deepEqual(
        warmRoot.locations.get(warmEntries.get("a")!),
        freshRoot.locations.get(freshEntries.get("a")!),
      );
      assert.deepEqual(
        warmRoot.locations.get(warmEntries.get("b")!),
        freshRoot.locations.get(freshEntries.get("b")!),
      );
      assert.equal(warmRoot.positions, freshRoot.positions);
    } finally {
      dbMap.close();
      dbFresh.close();
    }

    // 2. P2 #11: `createJobQueue` closing session while async `verify` is pending returns `stale` with 0 stores.
    for (const phase of ["cached-verify", "result-verify"] as const) {
      const dbJob = createDatabase();
      const storage = createStorage();
      const enqueue = createJobQueue(dbJob);
      let releaseVerify!: () => void;
      const verifyGate = new Promise<void>((resolve) => {
        releaseVerify = resolve;
      });
      if (phase === "cached-verify") {
        // Seed storage first in an open session so `stored` is found.
        const seedRes = await enqueue("", {
          name: "job",
          identity: "id-1",
          sdkIdentity: "sdk-1",
          storage,
          maximumBytes: 1024,
          verify: async () => null,
          run: async () => ({ identity: "id-1", bytes: new Uint8Array([1, 2, 3]) }),
        });
        assert.ok(seedRes.success);
      }
      const storesBefore: number = storage.calls.filter((c) => c === "store").length;
      const pending = enqueue("", {
        name: "job",
        identity: "id-1",
        sdkIdentity: "sdk-1",
        storage,
        maximumBytes: 1024,
        replace: phase === "result-verify",
        verify: async () => {
          await verifyGate;
          return null;
        },
        run: async () => ({ identity: "id-1", bytes: new Uint8Array([4, 5, 6]) }),
      });
      // Give the microtask queue a tick to enter `verify`, then close the database before releasing `verify`.
      await Promise.resolve();
      await Promise.resolve();
      dbJob.close();
      releaseVerify();
      const outcome = await pending;
      assert.ok(!outcome.success);
      assert.equal(outcome.errors[0]?.kind, "stale");
      assert.equal(storage.calls.filter((c) => c === "store").length, storesBefore);
    }

    // 3. P2 #11: Cross-entry reuse attributes observer `entry` and `revision` to the current entry.
    const events: { readonly type: string; readonly entry: string; readonly revision: number }[] = [];
    const dbEntry = createDatabase({
      observe(event) {
        if (event.type === "execute" || event.type === "reuse")
          events.push({ type: event.type, entry: event.entry, revision: event.revision });
      },
    });
    try {
      const pure = dbEntry.register<number, number, never>({
        name: "r2.crossEntry",
        execute: (_context, { input }) => ({ success: true, value: input * 3 }),
      });
      assert.ok(dbEntry.submit("entry-a", [sequence("s1", "1")]).success);
      assert.ok(dbEntry.submit("entry-b", [sequence("s2", "2")]).success);
      assert.ok(dbEntry.submit("entry-b", { update: [sequence("s2", "3")] }).success);
      const rA = dbEntry.bind("entry-a", [])({}, (c) => pure(c, { input: 5 }));
      const rB = dbEntry.bind("entry-b", [])({}, (c) => pure(c, { input: 5 }));
      assert.ok(rA.success && rB.success && rA.value === 15 && rB.value === 15);
      const reuseEv = events.find((e) => e.type === "reuse");
      assert.ok(reuseEv !== undefined);
      assert.equal(reuseEv.entry, "entry-b");
      assert.equal(reuseEv.revision, 2);
    } finally {
      dbEntry.close();
    }

    // 4. P2 #12: Lazy family installation + `codeVersion` partitioning in one `sharedStore`.
    const session = createSession({}, productionServices);
    try {
      assert.equal(session.database.store.queries.size, 0);
      const view = session.open("");
      assert.ok(session.database.submit("", [box(2)]).success);
      assert.ok(view.model.product("box", { type: "restExtent" }).success);
      assert.ok(session.database.store.queries.has("model.bind"));
      assert.equal(session.database.store.queries.has("stagingCompilation.played"), false);
    } finally {
      session.database.close();
    }

    const shared = AutoMovieCompiler.createSharedStore({ version: "r2-p2-12" });
    const runsByCode: string[] = [];
    const openByCode = (compilerDigest: string) =>
      new AutoMovieCompiler({
        shared,
        identity: () => ({
          productionDigest: "p",
          compilerDigest,
          runtime: "r",
          platform: "p",
          architecture: "a",
        }),
        observe(event) {
          if (event.type === "execute" && event.name === "model.assembly")
            runsByCode.push(compilerDigest);
        },
      });
    const cA1 = openByCode("code-a");
    const cA2 = openByCode("code-a");
    const cB = openByCode("code-b");
    try {
      for (const c of [cA1, cA2, cB]) assert.ok(c.replace([box(2)]).success);
      assert.ok(cA1.model.product("box", { type: "restExtent" }).success);
      assert.ok(cA2.model.product("box", { type: "restExtent" }).success);
      assert.ok(cB.model.product("box", { type: "restExtent" }).success);
      assert.deepEqual(runsByCode, ["code-a", "code-b"]);
    } finally {
      cA1.close();
      cA2.close();
      cB.close();
      shared.close();
    }
  });
});

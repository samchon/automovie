import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerStorage,
  IAutoMovieDeclaration,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingContinuation,
  IAutoMovieStagingDemand,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import type { IDatabase } from "../records/IDatabase";
import { createDatabase } from "../records/createDatabase";
import { readArchive } from "../records/readArchive";
import { writeArchive } from "../records/writeArchive";
import { SLIDING_COMPILATION } from "../test/SLIDING_COMPILATION";
import { createBarrierStaging } from "../test/createBarrierStaging";
import { createStorage } from "../test/createStorage";
import { sequence } from "../test/sequence";
import type { ICompilationInput } from "./ICompilationInput";
import { keepCompilation } from "./keepCompilation";
import { readJoin } from "./readJoin";
import { recordCompilation } from "./recordCompilation";

type Kept = Awaited<ReturnType<typeof keepCompilation>>;

/** A staging whose made-up compile slides the block by `metres` and by what the declaration `reach` says. */
function slide(metres: number, line: number = 1): IAutoMovieStaging {
  const location = { file: "slide.ts", line, column: 1 };
  return {
    type: "staging", id: "slide", location, bodies: [], clearance: null,
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 }, gravity: { x: metres, y: -9.81, z: 0 },
    statements: [{ type: "instant", id: "meet", location, at: { type: "second", second: 2 } }],
  };
}

type Compiled = ReturnType<Parameters<typeof keepCompilation>[0]["compile"]>;

/** The block between two places in two seconds. With a `fault` it is told not to be as declared. */
function slidingFrom(from: number, to: number, { warning, fault }: { readonly warning?: string; readonly fault?: string }): Compiled {
  const { motion, report } = SLIDING_COMPILATION;
  const digest: string = `from ${from} to ${to}`;
  const find = (severity: "error" | "warning", reason: string): Extract<Compiled, { readonly success: false }>["errors"][number] => ({
    domain: "compiler", producer: "test", kind: "uncalculated", severity, segments: [], path: "", sources: [],
    iterations: [], value: null, expected: "Nothing", reason, fix: "Nothing.",
  });
  return {
    ...(fault === undefined ? { success: true as const } : { success: false as const, errors: [find("error", fault)] }),
    value: {
      motion: {
        ...motion, digest,
        curves: motion.curves.map((curve, i) =>
          i ? curve : { ...curve, coefficients: Float64Array.of(from, (to - from) / 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0) }),
      },
      report: {
        ...report, motion: digest,
        statements: [{
          statement: { path: ["meet"], passes: [] }, location: { file: "", line: 1, column: 1 },
          answers: [], unread: [], assumed: [], removed: null,
        }],
      },
    },
    ...(warning !== undefined && { warnings: [find("warning", warning)] }),
  };
}

function endOf({ motion }: IAutoMovieStagingCompilation): number {
  return motion.curves[0]!.coefficients[0]! + 2 * motion.curves[0]!.coefficients[1]!;
}

/** One process: a session with these declarations, whose compile is made up unless `real` is given. */
function open(declarations: readonly IAutoMovieDeclaration[], props: {
  readonly compiler?: string;
  readonly warning?: string;
  readonly fault?: string;
  readonly anonymous?: boolean;
  readonly real?: boolean;
} = {}): {
  readonly db: IDatabase;
  readonly runs: string[];
  readonly keep: (storage: IAutoMovieCompilerStorage, asked?: {
    readonly id?: string;
    readonly local?: IAutoMovieStaging;
    readonly continues?: IAutoMovieStagingContinuation;
  }) => Promise<Kept>;
  readonly ask: (id: string) => IAutoMovieStagingCompilation;
} {
  const identity = (): IAutoMovieCompilerStorage.IIdentity => ({
    productionDigest: "changes with every edit", compilerDigest: props.compiler ?? "one",
    runtime: "runtime", platform: "platform", architecture: "architecture",
  });
  const db: IDatabase = createDatabase(props.anonymous ? {} : { identity });
  assert.ok(db.submit("", declarations).success);
  const runs: string[] = [];
  const records = AutoMovieCompilerRecording.create({ registry: db });
  const real: AutoMovieCompilerStagingCompilation.ICompile | undefined = props.real ? AutoMovieCompilerStagingCompilation.install({
    records, rig: () => assert.fail("Every body states its rig in place."),
  }) : undefined;
  const compile = recordCompilation(records, (context, request) => {
    runs.push(request.staging.id);
    if (real) return real(context, request);
    const reach: number = Number(context.member("sequence", "reach")?.field("name")?.value ?? "0");
    const from: number = request.continues ? placeAt(request.continues) : 0;
    return slidingFrom(from, from + reach + request.staging.gravity.x, props);
  });
  return {
    db, runs,
    keep(storage, { id = "slide", local, continues } = {}): Promise<Kept> {
      const { state, findings } = readJoin(continues);
      return keepCompilation({
        database: db, identity: props.anonymous ? undefined : identity, compile, storage,
        request: { run: db.bind("", local ? [local] : []) },
        staging: { id, scope: [] },
        open: () => ({ input: { id, scope: [], continues: state }, told: findings }),
      });
    },
    ask(id): IAutoMovieStagingCompilation {
      const input: ICompilationInput = { id, scope: [], continues: null };
      const result = db.bind("", [])({}, (context) => compile(context, input));
      assert.ok(result.success);
      return result.value;
    },
  };
}

/** Where the block stands along its way in the state that was handed on. */
function placeAt({ bodies: [body] }: IAutoMovieStagedState): number {
  assert.ok(body?.sample.type === "present");
  return body.sample.frames[0]!;
}

function accept(kept: Kept, type: "restored" | "rebuilt"): NonNullable<Kept["value"]> {
  assert.ok(kept.success, kept.success ? "" : kept.errors.map((error) => error.reason).join(" "));
  assert.equal(kept.value.type, type);
  return kept.value;
}

const REACH: IAutoMovieDeclaration = sequence("reach", "40");

describe("Using a stored compilation again", (): void => {
  test("one process builds it, and the next one restores the same without a run", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    const first = accept(await open([slide(1), REACH]).keep(storage), "rebuilt");
    assert.equal(endOf(first.compilation), 41);
    assert.equal(first.size, storage.objects.get(first.address)!.size);
    const next: ReturnType<typeof open> = open([slide(1), REACH]);
    assert.deepEqual(accept(await next.keep(storage), "restored"), { ...first, type: "restored" });
    assert.deepEqual(next.runs, []);
    assert.deepEqual(storage.calls, ["read", "store", "read"]);
    // Whoever asks for the compile in the same session meets the restored answer.
    assert.equal(endOf(next.ask("slide")), 41);
    assert.deepEqual(next.runs, []);
  });

  test("an edit elsewhere and a moved line leave it good, and the report shows the lines of today", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    accept(await open([slide(1), REACH]).keep(storage), "rebuilt");
    accept(await open([slide(1), REACH, sequence("other", "new")]).keep(storage), "restored");
    const moved: ReturnType<typeof open> = open([slide(1, 8), REACH]);
    const restored = accept(await moved.keep(storage), "restored");
    assert.deepEqual(restored.compilation.report.statements.map((one) => one.location), [{ file: "slide.ts", line: 8, column: 1 }]);
    assert.deepEqual(moved.runs, []);
  });

  test("an edit of what the staging says or of what the compile read elsewhere builds it anew, and so does the way back", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    const ends: number[] = [];
    for (const declarations of [
      [slide(1), REACH], [slide(1), sequence("reach", "50")], [slide(2), sequence("reach", "50")], [slide(2)], [slide(1), REACH],
    ]) ends.push(endOf(accept(await open(declarations).keep(storage), "rebuilt").compilation));
    assert.deepEqual(ends, [41, 51, 52, 2, 41]);
    // One address holds one object.
    assert.equal(storage.objects.size, 1);
  });

  test("another program has an address of its own", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    const first = accept(await open([slide(1)]).keep(storage), "rebuilt");
    const second = accept(await open([slide(1)], { compiler: "two" }).keep(storage), "rebuilt");
    assert.notEqual(first.address, second.address);
    accept(await open([slide(1)]).keep(storage), "restored");
  });

  test("a turned bit in any part of the object builds it anew and repairs the object", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    const { address, size } = accept(await open([slide(1)]).keep(storage), "rebuilt");
    // The digest, and what was read and answered.
    for (const place of [0, 6, 20, 45, size - 1]) {
      const stored: IAutoMovieCompilerStorage.IStored = storage.objects.get(address)!;
      const bytes: Uint8Array = stored.bytes.slice();
      bytes[place] = bytes[place]! ^ 1;
      storage.objects.set(address, { ...stored, bytes });
      assert.equal(endOf(accept(await open([slide(1)]).keep(storage), "rebuilt").compilation), 1);
      accept(await open([slide(1)]).keep(storage), "restored");
    }
  });

  test("warnings of the compile come back with it", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    for (const type of ["rebuilt", "restored"] as const) {
      const kept: Kept = await open([slide(1)], { warning: "a wish was missed" }).keep(storage);
      accept(kept, type);
      assert.deepEqual(kept.success && kept.warnings?.map((warning) => warning.reason), ["a wish was missed"]);
    }
  });

  test("a motion that is not all as declared is stored and comes back with what is wrong", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    for (const type of ["rebuilt", "restored"] as const) {
      const session: ReturnType<typeof open> = open([slide(1)], { fault: "nobody calculates it", warning: "a wish was missed" });
      const kept: Kept = await session.keep(storage);
      assert.ok(!kept.success);
      assert.ok(kept.value !== null);
      assert.equal(kept.value.type, type);
      assert.equal(endOf(kept.value.compilation), 1);
      assert.deepEqual(kept.errors.map(({ kind, reason }) => [kind, reason]), [["uncalculated", "nobody calculates it"]]);
      assert.deepEqual(kept.warnings?.map(({ reason }) => reason), ["a wish was missed"]);
      assert.deepEqual(session.runs, type === "rebuilt" ? ["slide"] : []);
    }
    assert.deepEqual(storage.calls, ["read", "store", "read"]);
  });

  test("a storage that fails costs work and never the motion", async (): Promise<void> => {
    const failures: readonly Partial<IAutoMovieCompilerStorage>[] = [
      { read: () => Promise.reject(new Error("no disk")) },
      { store: () => Promise.reject(new Error("no disk")) },
      { store: () => Promise.resolve(false) },
    ];
    for (const failure of failures) {
      const storage: ReturnType<typeof createStorage> = createStorage();
      const kept: Kept = await open([slide(1)]).keep({ ...storage, ...failure });
      assert.equal(endOf(accept(kept, "rebuilt").compilation), 1);
      assert.deepEqual(kept.success && kept.warnings?.map(({ kind, severity }) => [kind, severity]), [["storage", "warning"]]);
      assert.equal(storage.objects.size, 0);
    }
  });

  test("an edit while the storage is asked is stale, and what was computed for the old state is not answered", async (): Promise<void> => {
    for (const step of ["read", "store"] as const) {
      const storage: ReturnType<typeof createStorage> = createStorage();
      const session: ReturnType<typeof open> = open([slide(1)]);
      const editing = <Asked, Answer>(ask: (asked: Asked) => Promise<Answer>) => (asked: Asked): Promise<Answer> => {
        session.db.submit("", [slide(3)]);
        return ask(asked);
      };
      const kept: Kept = await session.keep(step === "read"
        ? { ...storage, read: editing(storage.read) } : { ...storage, store: editing(storage.store) });
      assert.ok(!kept.success);
      assert.deepEqual(kept.errors.map((error) => error.kind), ["stale"]);
    }
  });

  test("a staging that is handed over is tested by its content like a declared one", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    const ends: number[] = [];
    for (const [metres, type] of [[40, "rebuilt"], [40, "restored"], [50, "rebuilt"]] as const)
      ends.push(endOf(accept(await open([]).keep(storage, { local: slide(metres) }), type).compilation));
    assert.deepEqual(ends, [40, 40, 50]);
  });

  test("a session without an identity compiles and says that it stores nothing, and a staging that is not declared is told", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    const anonymous: Kept = await open([slide(1)], { anonymous: true }).keep(storage);
    assert.equal(endOf(accept(anonymous, "rebuilt").compilation), 1);
    assert.deepEqual(anonymous.success && anonymous.warnings?.map((warning) => warning.kind), ["storage"]);
    assert.deepEqual(storage.calls, []);
    const absent: Kept = await open([slide(1)]).keep(storage, { id: "walk" });
    assert.deepEqual(absent.success || absent.errors.map((error) => [error.kind, error.value]), [["reference", "walk"]]);
    assert.equal(storage.objects.size, 0);
  });
});

describe("Using a stored compilation that goes on from another motion", (): void => {
  /** 0 to 1 m in the first second, and on to `end` in the second one. The join stands at 1 s. */
  function before(join: number, end: number): IAutoMovieStagingContinuation {
    const { motion } = SLIDING_COMPILATION;
    const pieces: readonly number[] = [0, join, ...Array.from({ length: 10 }, () => 0), join, end - join, ...Array.from({ length: 10 }, () => 0)];
    const earlier: IAutoMovieStagedMotion = {
      ...motion, digest: `over ${join} to ${end}`,
      curves: motion.curves.map((curve, i) => i ? curve : { ...curve, times: Float64Array.of(0, 1, 2), coefficients: Float64Array.from(pieces) }),
    };
    return { motion: earlier, second: 1 };
  }

  test("another state at the join builds it anew from there", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    const first = accept(await open([slide(1)]).keep(storage, { continues: before(1, 2) }), "rebuilt");
    assert.equal(endOf(first.compilation), 2);
    accept(await open([slide(1)]).keep(storage, { continues: before(1, 2) }), "restored");
    const later = accept(await open([slide(1)]).keep(storage, { continues: before(6, 7) }), "rebuilt");
    assert.equal(endOf(later.compilation), 7);
    accept(await open([slide(1)]).keep(storage), "rebuilt");
  });

  test("a change after the join leaves it good", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    accept(await open([slide(1)]).keep(storage, { continues: before(1, 2) }), "rebuilt");
    accept(await open([slide(1)]).keep(storage, { continues: before(1, 9) }), "restored");
  });

  test("a second behind the end goes on from the end, and only this request is told so", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    const kept: Kept = await open([slide(1)]).keep(storage, { continues: { ...before(1, 2), second: 5 } });
    assert.ok(!kept.success && kept.value !== null);
    assert.equal(endOf(kept.value.compilation), 3);
    assert.deepEqual(kept.errors.map(({ kind, segments, value }) => [kind, segments, value]), [["range", ["continues", "second"], 5]]);
    accept(await open([slide(1)]).keep(storage, { continues: { ...before(1, 2), second: 2 } }), "restored");
  });
});

test("the engine's own compile of a barrier is restored to the last bit, and another angle is reached", async (): Promise<void> => {
  const storage: ReturnType<typeof createStorage> = createStorage();
  const angleOf = ({ motion }: IAutoMovieStagingCompilation): number => {
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
    assert.ok(prepared.success);
    const body = prepared.value.read({ second: 2 }).bodies[motion.bodies.findIndex(({ id }) => id === "barrier")];
    assert.ok(body?.type === "present");
    return body.values[0]!;
  };
  const session = (angle: number): ReturnType<typeof open> => open([createBarrierStaging({ angle })], { real: true });
  const first = accept(await session(40).keep(storage, { id: "barrier" }), "rebuilt");
  // The staging states a tolerance of 0.1 degrees.
  assert.ok(Math.abs(angleOf(first.compilation) - 40) <= 0.1);
  const next: ReturnType<typeof open> = session(40);
  assert.deepEqual(accept(await next.keep(storage, { id: "barrier" }), "restored").compilation, first.compilation);
  assert.deepEqual(next.runs, []);
  assert.ok(Math.abs(angleOf(accept(await session(50).keep(storage, { id: "barrier" }), "rebuilt").compilation) - 50) <= 0.1);
});

describe("Stored compilation robustness: demand alternation, nested causes, missing rig repair, and malformed archive recovery (Item 16)", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const makeRig = (id: string): IAutoMovieRig => ({
    type: "rig",
    id,
    links: [{
      id: "ball",
      mass: { mass: 1, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.01, y: 0.01, z: 0.01 }, products: { x: 0, y: 0, z: 0 } },
      solids: [],
    }],
  });

  function openReal(declarations: readonly IAutoMovieDeclaration[]) {
    const identity = (): IAutoMovieCompilerStorage.IIdentity => ({
      productionDigest: "p",
      compilerDigest: "real-v1",
      runtime: "runtime",
      platform: "platform",
      architecture: "architecture",
    });
    const db: IDatabase = createDatabase({ identity });
    assert.ok(db.submit("", declarations).success);
    const runs: string[] = [];
    const records = AutoMovieCompilerRecording.create({ registry: db });
    const real = AutoMovieCompilerStagingCompilation.install({
      records,
      rig: (context, reference) => {
        const found = context.member("rig", reference.id, reference.scope);
        if (!found) {
          return {
            success: false,
            value: null,
            errors: [{
              domain: "compiler",
              producer: "test.rig",
              kind: "reference",
              severity: "error",
              segments: [],
              path: "",
              sources: [],
              iterations: [],
              value: reference.id,
              expected: "A declared rig",
              reason: `Missing rig ${reference.id}`,
              fix: "Declare the rig.",
            }],
          };
        }
        return { success: true, value: found.field("links") ? ({
          type: "rig",
          id: found.id,
          links: found.field("links")!.value,
        } as IAutoMovieRig) : makeRig(reference.id) };
      },
    });
    const compile = recordCompilation(records, (context, request) => {
      runs.push(request.staging.id);
      return real(context, request);
    });
    return {
      db,
      runs,
      keep(storage: IAutoMovieCompilerStorage, id: string, demand?: IAutoMovieStagingDemand): Promise<Kept> {
        return keepCompilation({
          database: db,
          identity,
          compile,
          storage,
          request: { run: db.bind("", []) },
          staging: { id, scope: [] },
          open: () => ({ input: { id, scope: [], continues: null, ...(demand === undefined ? {} : { demand }) }, told: [] }),
        });
      },
    };
  }

  test("alternates selective demand / report:false vs full compilation in one storage address, tracks location shifts with nested causes, repairs missing rig, and ignores unrelated edits after restore", async (): Promise<void> => {
    const storage = createStorage();
    const barrier = createBarrierStaging({ angle: 40 });
    const selective: IAutoMovieStagingDemand = { outputs: [{ body: "barrier" }], report: false };

    // 1. Selective demand with `report: false` builds, then restores with 0 runs.
    const s1 = openReal([barrier]);
    const sel1 = accept(await s1.keep(storage, "barrier", selective), "rebuilt");
    s1.db.close();
    const s2 = openReal([barrier]);
    const sel2 = accept(await s2.keep(storage, "barrier", selective), "restored");
    assert.deepEqual(sel2.compilation, sel1.compilation);
    assert.deepEqual(s2.runs, []);
    // Unrelated edit after restore keeps the cached compilation without re-running.
    assert.ok(s2.db.submit("", { add: [sequence("unrelated", "x")] }).success);
    assert.deepEqual(accept(await s2.keep(storage, "barrier", selective), "restored").compilation, sel1.compilation);
    assert.deepEqual(s2.runs, []);
    s2.db.close();

    // 2. Switching to full demand (`undefined`) on the same storage address rebuilds cleanly, then restores.
    const s3 = openReal([barrier]);
    const full1 = accept(await s3.keep(storage, "barrier"), "rebuilt");
    assert.equal(full1.address, sel1.address);
    s3.db.close();
    const s4 = openReal([barrier]);
    const full2 = accept(await s4.keep(storage, "barrier"), "restored");
    assert.deepEqual(full2.compilation, full1.compilation);
    assert.deepEqual(s4.runs, []);
    s4.db.close();

    // 3. Location shift with nested causes + missing rig -> repaired rig.
    const refStage = (line: number): IAutoMovieStaging => ({
      type: "staging",
      id: "ref-stage",
      location: { file: "ref.ts", line, column: 1 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "stop" },
      bodies: [{
        id: "b",
        location: { file: "ref.ts", line: line + 1, column: 1 },
        rig: { type: "reference", target: "rig", id: "ball", location: { file: "ref.ts", line: line + 2, column: 1 } },
        start: { in: { type: "world" }, place: { position: { x: 0, y: 2, z: 0 }, rotation: still } },
      }],
      statements: [{ type: "instant", id: "stop", location: { file: "ref.ts", line: line + 3, column: 1 }, at: { type: "second", second: 1 } }],
    });
    const refStorage = createStorage();
    const missing1 = openReal([refStage(10)]);
    const fail1 = await missing1.keep(refStorage, "ref-stage");
    assert.ok(!fail1.success);
    assert.equal(fail1.value, null);
    assert.deepEqual(
      fail1.errors.map((e) => ({
        kind: e.kind,
        segments: e.segments,
        sources: e.sources,
        causes: e.causes?.map((c) => ({ kind: c.kind, sources: c.sources })) ?? [],
      })),
      fail1.errors.map((e) => ({
        kind: e.kind,
        segments: e.segments,
        sources: [
          { file: "ref.ts", line: 10, column: 1 },
          { file: "ref.ts", line: 11, column: 1 },
          { file: "ref.ts", line: 12, column: 1 },
        ],
        causes: e.causes?.map((c) => ({ kind: c.kind, sources: c.sources })) ?? [],
      })),
    );
    assert.ok(fail1.errors.some((e) => e.kind === "reference" && e.value === "ball"));
    assert.deepEqual(missing1.runs, ["ref-stage"]);
    missing1.db.close();

    // Moving the source lines updates reported error sources cleanly, keeping the same ordered
    // error kinds/paths/causes and updated 3-level source stack (value: null is unarchived).
    const missing2 = openReal([refStage(40)]);
    const fail2 = await missing2.keep(refStorage, "ref-stage");
    assert.ok(!fail2.success);
    assert.equal(fail2.value, null);
    assert.equal(fail2.errors.length, fail1.errors.length);
    assert.deepEqual(
      fail2.errors.map((e) => [e.kind, e.segments, e.value, e.causes?.map((c) => c.kind) ?? []]),
      fail1.errors.map((e) => [e.kind, e.segments, e.value, e.causes?.map((c) => c.kind) ?? []]),
    );
    assert.deepEqual(
      fail2.errors.map((e) => e.sources),
      fail1.errors.map(() => [
        { file: "ref.ts", line: 40, column: 1 },
        { file: "ref.ts", line: 41, column: 1 },
        { file: "ref.ts", line: 42, column: 1 },
      ]),
    );
    missing2.db.close();

    // A partial failure WITH a non-null motion IS archived: shifting its source lines restores
    // the retained partial compilation with updated current lines and zero extra solves.
    const partialStorage = createStorage();
    const partial1 = open([slide(1, 10), REACH], { fault: "partial miss" });
    const keptPartial1 = await partial1.keep(partialStorage);
    assert.equal(keptPartial1.success, false);
    assert.ok(keptPartial1.value !== null);
    assert.equal(keptPartial1.value.type, "rebuilt");
    assert.equal(keptPartial1.value.compilation.report.statements[0]?.location?.line, 10);
    assert.deepEqual(partial1.runs, ["slide"]);
    partial1.db.close();

    const partial2 = open([slide(1, 40), REACH], { fault: "partial miss" });
    const keptPartial2 = await partial2.keep(partialStorage);
    assert.equal(keptPartial2.success, false);
    assert.ok(keptPartial2.value !== null);
    assert.equal(keptPartial2.value.type, "restored");
    assert.equal(keptPartial2.value.compilation.report.statements[0]?.location?.line, 40);
    assert.deepEqual(keptPartial2.errors.map((e) => e.reason), ["partial miss"]);
    assert.deepEqual(partial2.runs, []);
    partial2.db.close();

    // Adding the missing rig repairs the compilation and stores the valid result.
    const repaired = openReal([makeRig("ball"), refStage(40)]);
    const ok = accept(await repaired.keep(refStorage, "ref-stage"), "rebuilt");
    repaired.db.close();
    const restoredAfterRepair = openReal([makeRig("ball"), refStage(40)]);
    assert.deepEqual(accept(await restoredAfterRepair.keep(refStorage, "ref-stage"), "restored").compilation, ok.compilation);
    assert.deepEqual(restoredAfterRepair.runs, []);
    restoredAfterRepair.db.close();

    // 4. Valid-envelope archive with a malformed encoded answer rebuilds & repairs storage without throwing.
    const badStorage = createStorage();
    const seed = open([slide(1), REACH]);
    const seeded = accept(await seed.keep(badStorage), "rebuilt");
    seed.db.close();
    const storedBefore = badStorage.objects.get(seeded.address)!;
    const validRows = readArchive(storedBefore.bytes);
    assert.equal(validRows.length, 1);
    const poisonedBytes = writeArchive([
      { ...validRows[0]!, answer: AutoMovieGeometryPlainContentOperations.encodePlainContent({ malformed: true }).bytes },
    ]);
    badStorage.objects.set(seeded.address, {
      ...storedBefore,
      bytes: poisonedBytes,
      size: poisonedBytes.length,
    });
    const recovered = open([slide(1), REACH]);
    const rebuilt = accept(await recovered.keep(badStorage), "rebuilt");
    assert.equal(endOf(rebuilt.compilation), 41);
    assert.deepEqual(recovered.runs, ["slide"]);
    recovered.db.close();
    // Next session restores cleanly from the repaired storage without rebuilding.
    const verifyRepaired = open([slide(1), REACH]);
    assert.equal(endOf(accept(await verifyRepaired.keep(badStorage), "restored").compilation), 41);
    assert.deepEqual(verifyRepaired.runs, []);
    verifyRepaired.db.close();
  });
});

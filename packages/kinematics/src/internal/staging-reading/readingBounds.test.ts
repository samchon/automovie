import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createCartRig } from "../test/trial/createCartRig";
import { createReachRig } from "../test/trial/createReachRig";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { placeStand } from "../test/trial/placeStand";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { addDuration } from "./addDuration";
import { addMoment } from "./addMoment";
import { checkRigMass } from "./checkRigMass";
import { createReading } from "./createReading";
import { drawGroup } from "./drawGroup";
import { approachKeys } from "./approachKeys";
import { leastDistances } from "./leastDistances";
import { limitUnknowns } from "./limitUnknowns";
import { listStatements } from "./listStatements";
import { locateDeclared } from "./locateDeclared";
import { mendText } from "./mendText";
import { orderDistance } from "./orderDistance";
import { prepareBounds } from "./prepareBounds";
import { readDecisions } from "./readDecisions";
import { readOrder } from "./readOrder";

test.each([8, 16])("trial rows and carts read %i names once and keep renamed links connected", (count) => {
  let hinges = 0;
  let wheels = 0;
  const names: string[] = [];
  for (let i = 0; i < count; ++i)
    Object.defineProperty(names, i, { get() { ++hinges; return "row" + i; } });
  const row = createRowRig("train", names, { speed: 60 });
  const cart = createCartRig("bed", Array.from({ length: count }, (_, i) => ({
    get id() { ++wheels; return "axle" + i; },
    steers: i % 2 === 1,
  })));
  for (let i = 0; i < count; ++i) {
    const joint = row.joints![i]!;
    assert.equal(joint.parent, i ? "row" + (i - 1) + "Link" : "root");
    assert.equal(joint.child, "row" + i + "Link");
    const hub = cart.joints![i + Math.floor((i + 1) / 2)]!;
    assert.equal(hub.child, "axle" + i + "Wheel");
    assert.equal(hub.parent, i % 2 ? "axle" + i + "Arm" : "bed");
    assert.equal(cart.sites![i]!.id, "axle" + i + "Tread");
  }
  assert.deepEqual({ hinges, wheels }, { hinges: count, wheels: count });
});

test.each([4, 8])("a trial arm reads %i axes once and gives each joint its own rotation", (count) => {
  let reads = 0;
  const axes: ("x" | "y")[] = [];
  for (let i = 0; i < count; ++i)
    Object.defineProperty(axes, i, { get() { ++reads; return i % 2 ? "x" : "y"; } });
  const rig = createReachRig("reach", axes, 0.25, 30);
  const joints = rig.joints!;
  assert.equal(joints.length, count);
  for (const [i, joint] of joints.entries()) {
    assert.equal(joint.parent, i === 0 ? "root" : "h" + (i - 1) + "Link");
    assert.equal(joint.child, "h" + i + "Link");
    assert.deepEqual(joint.frame.position, { x: 0, y: 0, z: i ? 0.25 : 0 });
    assert.deepEqual(joint.frame.rotation, { x: 0, y: 0, z: 0, w: 1 });
  }
  assert.deepEqual({ reads, rotations: new Set(joints.map(({ frame }) => frame.rotation)).size },
    { reads: count, rotations: count });
});

test.each([4, 8])("trial inputs give %i renamed bodies independent poses and fresh supports", (count) => {
  const entries = Array.from({ length: count }, (_, i) => placeBody("actor" + i, GROUND_RIG));
  const floor = Array.from({ length: count }, () => placeGround());
  const stands = Array.from({ length: count }, (_, i) =>
    placeStand("stand" + i, { x: i, y: i + 1, z: 0 }, { x: 1, z: i + 2 }));
  assert.deepEqual(entries.map(({ id }) => id), entries.map((_, i) => "actor" + i));
  assert.equal(new Set(entries.map(({ start }) => start!.place)).size, count);
  assert.equal(new Set(floor.map(({ rig }) => rig)).size, count);
  assert.equal(new Set(stands.map(({ start }) => start!.place!.rotation)).size, count);
  for (const [i, stand] of stands.entries())
    assert.deepEqual(stand.start!.place!.position, { x: i, y: (i + 1) / 2, z: 0 });
});

test("seeded equal weights keep their draw at both extremes and after exclusion", () => {
  const pick = (weight: number, seed?: number, groups: number[] = [2, 0]) => drawGroup({
    type: "choice", id: "pick", at: atMoment("begin"), seed,
    groups: ["left", "excluded", "right"].map((id) => ({ id, weight, statements: [] })),
  }, { path: ["pick"], passes: [1] }, groups);
  const seen = new Set<number>();
  for (let seed = 0; seed < 32; ++seed) {
    const expected = pick(1, seed);
    seen.add(expected);
    for (const weight of [1e308, Number.MIN_VALUE]) assert.equal(pick(weight, seed), expected);
  }
  assert.deepEqual(seen, new Set([2, 0]));
  assert.equal(pick(1e308), 2);
  assert.equal(pick(1, 1, []), -1);
});

test("nested cycles count the actual passes and refuse the product before opening any", () => {
  const repeat = (id: string, count: number, ...statements: IAutoMovieStagingStatement[]): IAutoMovieStagingCycle => ({
    type: "cycle", id, from: atMoment("start"), period: { least: 1 },
    until: { type: "passes", count }, members: [{ phase: 0, statements }],
  });
  for (const count of [4, 8]) {
    const statements = [repeat("a", count, repeat("b", 8, momentAt("key", 0)))];
    const read = createReading("test", { ...TRIAL_SETTING, id: "nested", bodies: [], statements }, {}, readDecisions([], new Map()));
    listStatements(read, statements, ["statements"]);
    assert.equal(read.numbered.length, count * 8);
    assert.equal(read.expansion!.passes, count * 9);
    assert.deepEqual(read.numbered.at(-1)!.address.passes, [count - 1, 7]);
    // Leave only enough room for the outer cycle. Never allocate a large case.
    read.expansion!.passes = 100_000 - count;
    const before = read.moments.length;
    listStatements(read, [repeat("c", count, repeat("d", 8))], ["statements"]);
    assert.equal(read.moments.length, before);
    assert.deepEqual(read.report.errors.map(({ kind }) => kind), ["range"]);
  }
});

test("a principal moment cannot exceed the other two at any scale", () => {
  for (const scale of [1e-16, 1, 5e307]) {
    for (const ratio of [1, 2, 3]) {
      const report = AutoMovieGeometryRigReadingOperations.openReport("mass");
      const zero = { x: 0, y: 0, z: 0 };
      checkRigMass(report, ["mass"], {
        mass: 1, centre: zero, products: zero,
        moments: { x: scale, y: scale, z: ratio * scale },
      });
      assert.equal(report.errors.length, ratio === 3 ? 1 : 0);
    }
  }
});

test("RD2: leastDistances solves DAGs, fixed-second SCCs, and between shares in one SCC pass without O(V*E) sweeps", () => {
  const n: number = 40;
  const moments: IAutoMovieResolvedMoment[] = Array.from({ length: n + 1 }, (_, i) => ({
    statement: null,
    side: i === 0 ? "begin" : "at",
    second: i === 10 ? 10 : i === 20 ? 20 : null,
    between: i === n ? { from: 4, to: 12, share: 0.25 } : null,
    shift: 0,
  }));
  let leastReads: number = 0;
  const durations: IAutoMovieResolvedDuration[] = Array.from({ length: n - 1 }, (_, i) => ({
    from: i,
    to: i + 1,
    get least(): number {
      ++leastReads;
      return 1;
    },
    most: Infinity,
    prefers: null,
    statement: null,
    limit: null,
  }));
  const solver = leastDistances.prepare(moments, durations);
  // Building the SCC graph reads each duration once (N-1 reads vs O(N^2) Bellman-Ford sweeps).
  assert.equal(leastReads, n - 1);

  const fromZero: Float64Array = solver(0);
  assert.equal(fromZero[0], 0);
  assert.equal(fromZero[n - 1], n - 1);
  // Between (4, 12) at share 0.25 -> 0.75 * 4 + 0.25 * 12 = 6.
  assert.equal(fromZero[n], 6);

  // Fixed-second 2-cycles (0 <-> 10 <-> 20) allow reaching 0 (-10) and 20 (+10) from 10.
  const fromTen: Float64Array = solver(10);
  assert.equal(fromTen[0], -10);
  assert.equal(fromTen[20], 10);
  assert.equal(fromTen[n], -4);

  // Later DAG source skips earlier SCCs; earlier vertices remain -Infinity.
  const fromThirty: Float64Array = solver(30);
  assert.equal(fromThirty[0], -Infinity);
  assert.equal(fromThirty[29], -Infinity);
  assert.equal(fromThirty[30], 0);
  assert.equal(fromThirty[39], 9);

  // Repeated queries on the prepared solver read zero additional durations.
  assert.equal(leastReads, n - 1);

  // Positive control: adding a contradicting positive cycle raises distances and still terminates.
  const cyclic = leastDistances(moments.slice(0, 6), [
    ...Array.from({ length: 5 }, (_, i): IAutoMovieResolvedDuration => ({
      from: i, to: i + 1, least: 1, most: Infinity, prefers: null, statement: null, limit: null,
    })),
    { from: 5, to: 0, least: 2, most: Infinity, prefers: null, statement: null, limit: null },
  ], 0);
  assert.ok(cyclic[0]! > 0);
});

test.each([32, 64])("a chain of %i clock shares revisits only the bounds that have changed", (count) => {
  let reads = 0;
  const moments = Array.from({ length: count + 2 }, (_, i): IAutoMovieResolvedMoment => ({
    statement: null, side: "at", shift: 0, second: i === 1 ? 1 : null,
    between: i < 2 ? null : {
      from: i - 1, to: 0,
      get share() { ++reads; return 0.5; },
    },
  }));
  const run = leastDistances.prepare(moments, [{
    from: count + 1, to: 0, least: -1, most: Infinity, prefers: null, statement: null, limit: null,
  }]);
  const row = run(0);
  for (let i = 1; i < row.length; ++i) assert.equal(row[i], 2 ** (1 - i));
  assert.ok(reads <= 8 * count, String(reads));
});

test.each([16, 32])("%i new offsets and shares extend the known clock without reading its bounds again", (count) => {
  const order = readOrder(createReading("test", {
    ...TRIAL_SETTING, id: "clock", bodies: [], statements: [],
  }, {}, readDecisions([], new Map())));
  const { reading } = order;
  let reads = 0;
  for (let i = 0; i < count; ++i)
    reading.durations.push({
      from: 0, to: addMoment(reading, null, "at"),
      get least() { ++reads; return i + 1; },
      most: Infinity, prefers: null, statement: null, limit: null,
    });
  assert.equal(orderDistance(order, 0, count + 1), count);
  for (let i = 0; i < count; ++i) {
    const to = addMoment(reading, null, "at");
    addDuration(reading, null, i + 2, to, 1, 1);
    const half = addMoment(reading, null, "at", null, { from: 0, to, share: 0.5 });
    assert.equal(orderDistance(order, 0, half), (i + 2) / 2);
    assert.equal(orderDistance(order, 0, to), i + 2);
  }
  assert.equal(reads, count);
  // A new bound on an earlier moment does change the previously known answers.
  addDuration(reading, null, 0, 2, 9);
  assert.equal(orderDistance(order, 0, 2), 9);
  assert.equal(orderDistance(order, 0, count + 3), 5);
});

test("RD13: mendText groups remedies once per level instead of scanning all remedies per slot", (): void => {
  const items: readonly number[] = Array.from({ length: 64 }, (_, i) => i);
  let atReads: number = 0;
  const remedies: readonly AutoMovieGeometryRigReadingOperations.IReadingRemedy[] = Array.from({ length: 16 }, (_, i) => {
    const path: AutoMovieGeometryRigReadingOperations.ReadingPath = ["items", i * 4];
    return {
      get at(): AutoMovieGeometryRigReadingOperations.ReadingPath {
        ++atReads;
        return path;
      },
      to: -1,
    };
  });
  const mended = mendText({ items }, remedies);
  assert.equal(mended.items.length, 64);
  for (let i: number = 0; i < 64; ++i)
    assert.equal(mended.items[i], i % 4 === 0 ? -1 : i);
  // Old code scanned 16 remedies for each of 64 indices (1024+ reads); grouped pass reads `at` <= 120 times.
  assert.ok(atReads <= 120, `expected O(R) remedy reads, got ${atReads}`);
});

test("RD13: approachKeys pre-indexes own parts instead of scanning parts per coordinate query", (): void => {
  const own = Array.from({ length: 24 }, (_, i) => ({
    coordinate: { body: "b", of: `c${i}` },
    later: i * 0.1,
  }));
  let coordReads: number = 0;
  const atoms = own.map((entry, i) => ({
    type: "coordinate" as const,
    path: ["approach", "own", i] as AutoMovieGeometryRigReadingOperations.ReadingPath,
    owner: entry as unknown as Readonly<Record<string, unknown>>,
    use: {
      body: 0,
      get coordinates(): Int32Array {
        ++coordReads;
        return Int32Array.of(i);
      },
      shares: null,
    },
  }));
  const keyOf = approachKeys({ own } as Parameters<typeof approachKeys>[0], ["approach"], atoms);
  const keys: string[] = [];
  for (let c: number = 0; c < 48; ++c) keys.push(keyOf(0, c));
  // Coordinates 0..23 have distinct own entries; 24..47 share the default common key.
  assert.notEqual(keys[0], keys[1]);
  assert.equal(keys[24], keys[47]);
  // Indexing once reads each atom's `coordinates` once (24), not 24 * 48 = 1152 times.
  assert.ok(coordReads <= 48, `expected O(|own|) coordinate reads, got ${coordReads}`);
});

test("RD13: limitUnknowns checks root membership in O(1) instead of scanning roots per unknown", (): void => {
  const bodyCount: number = 64;
  const roots: Int32Array = Int32Array.from({ length: bodyCount + 1 }, (_, i) => i * 2);
  let includesCalls: number = 0;
  Object.defineProperty(roots, "includes", {
    configurable: true,
    value(value: number): boolean {
      ++includesCalls;
      return Int32Array.prototype.includes.call(this, value);
    },
  });
  const may: ReadonlySet<number> = new Set(Array.from({ length: bodyCount }, (_, i) => i * 2 + 1));
  const resolved = {
    statement: { type: "goal", by: [] },
  } as unknown as Parameters<typeof limitUnknowns>[2];
  const kept = limitUnknowns(
    {} as Parameters<typeof limitUnknowns>[0],
    roots,
    resolved,
    [],
    may,
  );
  // `by` is restricted (empty -> no coordinates) and `roots` is undefined -> non-root unknowns excluded.
  assert.equal(kept.size, 0);
  // Must not call O(B) `roots.includes` per unknown in `may` (old code: 64 calls).
  assert.equal(includesCalls, 0);
  // Verify root unknown is still kept when `roots` is undefined and `by` is restricted.
  const keptWithRoot = limitUnknowns(
    {} as Parameters<typeof limitUnknowns>[0],
    roots,
    resolved,
    [],
    new Set([0, 1, 4, 5]),
  );
  assert.deepEqual([...keptWithRoot].sort((a, b) => a - b), [0, 4]);
});

test("RD13: prepareBounds reuses prepared leastDistances solver across alternating stops", (): void => {
  const n: number = 24;
  const moments: IAutoMovieResolvedMoment[] = Array.from({ length: n }, (_, i) => ({
    statement: null,
    side: i === 0 ? "begin" : "at",
    second: null,
    between: null,
    shift: 0,
  }));
  let leastReads: number = 0;
  const durations: IAutoMovieResolvedDuration[] = Array.from({ length: n - 1 }, (_, i) => ({
    from: i,
    to: i + 1,
    get least(): number {
      ++leastReads;
      return 1;
    },
    most: Infinity,
    prefers: null,
    statement: null,
    limit: null,
  }));
  const reading = { entries: [], moments, durations } as unknown as Parameters<typeof prepareBounds>[0];
  const bounds = prepareBounds(reading);
  // Query 4 distinct stops towards 3 later moments (exceeds the 2 destinations that are kept).
  for (const stop of [0, 5, 10, 15])
    for (const last of [n - 1, n - 2, n - 3])
      assert.equal(bounds(stop, last), last - stop);
  // Solver builds SCC graph once (23 duration reads) instead of 4 * 23 = 92 reads.
  assert.equal(leastReads, n - 1);
  // A bound that is added counts from then on.
  durations.push({ from: 0, to: 5, least: 9, most: Infinity, prefers: null, statement: null, limit: null });
  assert.equal(bounds(0, n - 1), 9 + (n - 1 - 5));
  assert.equal(bounds(5, n - 1), n - 1 - 5);
});

test("RD13: locateDeclared.prepare indexes leftOut once and matches oracle with gaps", (): void => {
  const leftOut: readonly AutoMovieGeometryRigReadingOperations.ReadingPath[] = [
    ["statements", 1],
    ["statements", 4],
    ["statements", 7],
    ["bodies", 0],
  ];
  assert.deepEqual(locateDeclared([], ["statements", 5, "when"]), ["statements", 5, "when"]);
  const prepared = locateDeclared.prepare(leftOut);
  for (const query of [
    ["statements", 0],
    ["statements", 1],
    ["statements", 4],
    ["statements", 5],
    ["bodies", 0],
    ["bodies", 2],
  ] as const) {
    assert.deepEqual(prepared(query), locateDeclared(leftOut, query));
  }
  assert.deepEqual(prepared(["statements", 0]), ["statements", 0]);
  assert.deepEqual(prepared(["statements", 1]), ["statements", 2]);
  assert.deepEqual(prepared(["statements", 4]), ["statements", 6]);
  assert.deepEqual(prepared(["statements", 5]), ["statements", 8]);

  // Counted-work guard: indexing 32 left-out paths once reads each entry once across 32 queries.
  let entryReads: number = 0;
  const countedLeftOut: readonly AutoMovieGeometryRigReadingOperations.ReadingPath[] = Array.from({ length: 32 }, (_, i) => {
    const row: AutoMovieGeometryRigReadingOperations.ReadingPath = ["statements", i * 2];
    return new Proxy(row, {
      get(target, prop, receiver) {
        if (prop === "0") ++entryReads;
        return Reflect.get(target, prop, receiver);
      },
    });
  });
  const fast = locateDeclared.prepare(countedLeftOut);
  for (let i: number = 0; i < 32; ++i)
    assert.deepEqual(fast(["statements", i]), ["statements", i * 2 + 1]);
  assert.equal(entryReads, 32);
});

test("extending a clock preserves the round limit for contradictions and the reverse edge of a rounded offset", () => {
  for (const conflict of [true, false]) {
    const order = readOrder(createReading("test", {
      ...TRIAL_SETTING, id: "extended", bodies: [], statements: [],
    }, {}, readDecisions([], new Map())));
    const { reading } = order;
    const base = addMoment(reading, null, "at");
    addDuration(reading, null, 0, base, 0.1);
    if (conflict) addDuration(reading, null, base, base, 1);
    const prior = orderDistance(order, 0, base);
    const added = addMoment(reading, null, "at");
    addDuration(reading, null, base, added, 0.2, 0.2);
    const actual = orderDistance(order, 0, base);
    assert.equal(actual, leastDistances(reading.moments, reading.durations, 0)[base]);
    assert.ok(actual > prior);
  }
});

import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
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
import { momentAt } from "../test/trial/momentAt";
import { checkRigMass } from "./checkRigMass";
import { createReading } from "./createReading";
import { drawGroup } from "./drawGroup";
import { leastDistances } from "./leastDistances";
import { listStatements } from "./listStatements";
import { readDecisions } from "./readDecisions";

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
      const report = Reading.openReport("mass");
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

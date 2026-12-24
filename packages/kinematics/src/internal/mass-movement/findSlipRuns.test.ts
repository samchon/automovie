import type { IAutoMovieTolerance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISlipRun } from "./ISlipRun";
import { findSlipRuns } from "./findSlipRuns";

const TOLERANCE: IAutoMovieTolerance = { distance: 0.001, angle: 0.1, time: 0.001 };

/** The runs of a slip along X. */
const find = (speed: (second: number) => number, knots: readonly number[] = [0, 2]): readonly ISlipRun[] =>
  findSlipRuns((_, second) => ({ x: speed(second), y: 0, z: 0 }), knots, TOLERANCE)!;

describe("Times in which a contact slides", (): void => {
  test("a slip that comes to rest at a knot ends there", (): void => {
    const runs = find((second) => Math.max(0, 1 - second), [0, 1, 2]);
    assert.deepEqual(runs.map(({ from, to }) => [from, to]), [[0, 1]]);
    assert.ok(runs[0]!.last < 1 && runs[0]!.last > 0.99);
  });

  test("one that turns round is two, without a rest between them", (): void => {
    const runs = find((second) => 1 - second);
    assert.equal(runs.length, 2);
    assert.equal(runs[0]!.to, runs[1]!.from);
    assert.ok(Math.abs(runs[0]!.to - 1) < 3e-3);
    assert.deepEqual([runs[0]!.from, runs[1]!.to], [0, 2]);
  });

  test("a rest between two slips stays one", (): void => {
    const runs = find((second) => (second < 0.5 || second > 1.5 ? 0.1 : 0), [0, 0.5, 1.5, 2]);
    assert.equal(runs.length, 2);
    assert.ok(Math.abs(runs[0]!.to - 0.5) < 3e-3 && Math.abs(runs[1]!.from - 1.5) < 3e-3);
  });

  test("what goes on by no more than both ends may err is no slip", (): void => {
    assert.deepEqual(find(() => 0.0009), []);
    assert.equal(find(() => 0.0011).length, 1);
    assert.deepEqual(find((second) => 0.01 * Math.sin(10 * Math.PI * second), [0, 0.5, 1, 1.5, 2]), []);
  });

  test("an instant has none, and a slip that nobody can read has no answer", (): void => {
    assert.deepEqual(find(() => 1, [1, 1]), []);
    assert.equal(findSlipRuns(() => null, [0, 2], TOLERANCE), null);
  });
});

import type { IAutoMovieViewAxis } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanPathRunsCornered } from "./humanPathRunsCornered";
import { humanPathRunsEnds } from "./humanPathRunsEnds";
import { humanPathRunsExtreme } from "./humanPathRunsExtreme";
import { humanPathRunsIdentity } from "./humanPathRunsIdentity";
import { humanPathRunsJoints } from "./humanPathRunsJoints";
import { humanPathRunsLength } from "./humanPathRunsLength";
import { humanPathRunsMap } from "./humanPathRunsMap";
import { humanPathRunsNearest } from "./humanPathRunsNearest";
import { humanPathRunsPlace } from "./humanPathRunsPlace";
import { humanPathRunsRounded } from "./humanPathRunsRounded";
import { humanPathRunsSmooth } from "./humanPathRunsSmooth";

const AXIS: IAutoMovieViewAxis.IAxis = {
  at: (station) => ({ origin: [station, 0, 0], u: [0, 1, 0], v: [0, 0, 1] }),
};

describe("material run stations", () => {
  test("reads path length and ordered run ends from their own geometric inputs", () => {
    const straight = [[2, 3, 5], [5, 7, 5]];
    assert.deepEqual(humanPathRunsJoints(straight, []), [0, 5]);
    assert.equal(humanPathRunsLength([[0, 0, 0], [3, 4, 0], [3, 4, 12]]), 17);
    assert(Math.abs(humanPathRunsNearest(AXIS, 12, [7.25, 0, 0]) - 7.25) <= 1e-10);
    near(humanPathRunsEnds(AXIS, [[0, 0, 0], [7.25, 0, 0], [12, 0, 0]]), [0, 7.25, 12]);

    assert.throws(() => humanPathRunsLength([[0, 0, 0]]), /at least two centres/);
    assert.throws(() => humanPathRunsLength([[0, 0, 0], [0, 0, 0]]), /not positive/);
    assert.throws(
      () => humanPathRunsEnds(AXIS, [[0, 0, 0], [5, 0, 0], [2, 0, 0], [12, 0, 0]]),
      /run ends must increase/,
    );
  });

  test("extends the nearest end run and keeps the normalized material location", () => {
    const from: number[] = [0, 8, 12];
    const to: number[] = [10, 14, 22];
    assert.deepEqual(humanPathRunsPlace(-2, from), { run: 0, tau: -0.25 });
    assert.deepEqual(humanPathRunsPlace(8, from), { run: 0, tau: 1 });
    assert.deepEqual(humanPathRunsPlace(14, from), { run: 1, tau: 1.5 });
    assert.throws(() => humanPathRunsPlace(2, [0]), /two run ends/);

    const read = humanPathRunsMap(from, to);
    from[1] = 2;
    to[1] = 15;
    assert.deepEqual([-2, 4, 8, 10, 14].map(read), [9, 12, 14, 18, 26]);
    assert.strictEqual(humanPathRunsMap([1, 3], [1, 3]), humanPathRunsIdentity);
    assert.throws(() => humanPathRunsMap([0, 1], [0, 1, 2]), /matching run ends/);
    assert.throws(() => humanPathRunsMap([0, 1, 1], [0, 1, 2]), /must be increasing/);
  });

  test("finds the first extremum on the requested grid and skips absent readings", () => {
    const samples = new Map([[3, 9], [5, -4], [7, 9], [9, -4]]);
    const read = (station: number): number | null => samples.get(station) ?? null;
    assert.equal(humanPathRunsExtreme(read, 1, 10, 2, 1), 3);
    assert.equal(humanPathRunsExtreme(read, 1, 10, 2, -1), 5);
    assert.throws(() => humanPathRunsExtreme(read, 2, 8, 2, 1), /no reading/);
    assert.throws(() => humanPathRunsExtreme(read, 1, 10, 0, -1), /positive step/);
  });
});

describe("material turn windows", () => {
  test("gives the integrated smoothstep jet at both edges and the midpoint", () => {
    assert.deepEqual(humanPathRunsRounded(8, 10, 2), [0, 0, 0]);
    assert.deepEqual(humanPathRunsRounded(12, 10, 2), [2, 1, 0]);
    // The symmetric midpoint integrates to 5/64 of the full width.
    assert.deepEqual(humanPathRunsRounded(10, 10, 2), [5 / 16, 1 / 2, 15 / 32]);
    assert.deepEqual(humanPathRunsRounded(10, 10, 0), [0, 0, 0]);
    assert.deepEqual(humanPathRunsRounded(11, 10, 0), [1, 1, 0]);
  });

  test("keeps unchanged runs exact outside a locally rounded corner", () => {
    const read = humanPathRunsCornered([0, 10, 20], [0, 10, 30], [2]);
    assert.deepEqual(read.jet(8), [8, 1, 0]);
    assert.deepEqual(read.jet(10), [10 + 5 / 16, 1.5, 15 / 32]);
    assert.deepEqual(read.jet(12), [14, 2, 0]);
    assert.equal(read(20), 30);
    assert.throws(
      () => humanPathRunsCornered([0, 10, 20], [0, 10, 10], [2]),
      /not monotone/,
    );
  });

  test("blends a smooth turn while landing on the prescribed joint station", () => {
    const read = humanPathRunsSmooth([0, 10, 20], [0, 10, 30], [2]);
    // The two run speeds sum to three. The 5/16-mm blend weight on
    // either side makes their difference 10 / (10 - 2 * 5/16) = 16/15.
    near(read.jet(8), [116 / 15, 29 / 30, 0]);
    near(read.jet(10), [10, 1.5, 0.5]);
    near(read.jet(12), [206 / 15, 61 / 30, 0]);
    near(read.jet(20), [30, 61 / 30, 0]);
    assert.strictEqual(humanPathRunsSmooth([0, 1, 2], [0, 1, 2], [0.5]), humanPathRunsIdentity);
    assert.throws(
      () => humanPathRunsSmooth([0, 10, 20], [0, 10, 30], [11]),
      /windows overlap/,
    );
    assert.throws(
      () => humanPathRunsSmooth([0, 10, 20], [0, 0.01, 30], [2]),
      /solved ratio is not positive/,
    );
  });
});

function near(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  for (const [index, value] of expected.entries())
    assert(
      Math.abs(actual[index]! - value) <= 1e-10,
      `${actual} differs from ${expected}`,
    );
}

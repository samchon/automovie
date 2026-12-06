import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { boundHumanGroupCurve } from "./boundHumanGroupCurve";
import { prepareHumanGroupCurveCells } from "./prepareHumanGroupCurveCells";
import { prepareHumanGroupCurveRate } from "./prepareHumanGroupCurveRate";

describe("group curve cells", () => {
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    times: [1, 3, 4],
    width: 3,
    degree: 3,
    coefficients: [
      1, 2, 1, 0, 4, -2, 0, 0, 0, 0, 0, 0,
      9, 6, 0, 0, 0, -2, 0, 0, 0, 1, 0, 0,
    ],
  };

  test("owns interior keys on the opening cell and holds outside the sampled window", () => {
    const prepared = prepareHumanGroupCurveCells(curve);
    assert.deepEqual(prepared.keys, [1, 3, 4]);
    assert.deepEqual(prepared.cell(3), {
      origin: 3,
      axes: [
        [9, 6, 0, 0],
        [0, -2, 0, 0],
        [0, 1, 0, 0],
      ],
    });
    assert.deepEqual(prepared.cell(1), {
      origin: 1,
      axes: [
        [1, 2, 1, 0],
        [4, -2, 0, 0],
        [0, 0, 0, 0],
      ],
    });
    assert.deepEqual(prepared.cell(0.5).axes, [[], [], []]);
    assert.deepEqual(prepared.cell(4).axes, [[], [], []]);
  });

  test("bounds the sum of absolute component rates within one cell", () => {
    const prepared = prepareHumanGroupCurveRate(curve);
    // On [1, 2], dx/dt rises from 2 to 4 and |dy/dt| stays at 2.
    assertUpperBound(prepared.rate({ start: 1, end: 2 }), 6);
    assert.equal(prepared.rate({ start: 4, end: 5 }), 0);
  });

  test("cancels shared higher powers before bounding relative motion", () => {
    const left = { origin: 0, axes: [[0, 6, 2], [0, 0], []] };
    const right = { origin: 0, axes: [[8, 5, 2], [-2, -3], []] };

    // The relative derivative is (1, 3, 0) over the entire cell.
    assertUpperBound(boundHumanGroupCurve(left, right, 2, 0.5), 4.5);
  });
});

function assertUpperBound(actual: number | undefined, expected: number): void {
  assert.ok(
    actual !== undefined && expected <= actual && actual < expected + 1e-12,
  );
}

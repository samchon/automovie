import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isHumanBearingCurveFixed } from "./isHumanBearingCurveFixed";

describe("isHumanBearingCurveFixed", () => {
  test("holds a single-key curve whatever it writes", () => {
    assert.equal(
      isHumanBearingCurveFixed({ times: [2], width: 3, degree: 0, coefficients: [5, -1, 3] }),
      true,
    );
  });

  test("holds a vector whose every cell repeats the first cell's constant terms", () => {
    const held: IAutoMovieMotionHumanPreparedCurve = {
      times: [0, 1, 2],
      width: 3,
      degree: 3,
      coefficients: [
        5, 0, 0, 0, -1, 0, 0, 0, 3, 0, 0, 0,
        5, 0, 0, 0, -1, 0, 0, 0, 3, 0, 0, 0,
      ],
    };
    assert.equal(isHumanBearingCurveFixed(held), true);
  });

  test("refuses a vector that moves within a cell or jumps between cells", () => {
    const moving: IAutoMovieMotionHumanPreparedCurve = {
      times: [0, 1],
      width: 3,
      degree: 3,
      coefficients: [5, 0, 0.5, 0, -1, 0, 0, 0, 3, 0, 0, 0],
    };
    const jumping: IAutoMovieMotionHumanPreparedCurve = {
      times: [0, 1, 2],
      width: 3,
      degree: 3,
      coefficients: [
        5, 0, 0, 0, -1, 0, 0, 0, 3, 0, 0, 0,
        6, 0, 0, 0, -1, 0, 0, 0, 3, 0, 0, 0,
      ],
    };
    assert.equal(isHumanBearingCurveFixed(moving), false);
    assert.equal(isHumanBearingCurveFixed(jumping), false);
  });

  test("holds an attitude only with still increments and one origin at every key", () => {
    function attitude(
      coefficients: readonly number[],
      origins: readonly number[],
    ): IAutoMovieMotionHumanPreparedCurve {
      return { times: [0, 5], width: 4, degree: 1, coefficients, origins };
    }
    const quarter: readonly number[] = [0, Math.SQRT1_2, 0, Math.SQRT1_2];
    assert.equal(isHumanBearingCurveFixed(attitude([0, 0, 0, 0, 0, 0], [...quarter, ...quarter])), true);
    assert.equal(isHumanBearingCurveFixed(attitude([0, 0, 0, 1, 0, 0], [...quarter, ...quarter])), false);
    assert.equal(isHumanBearingCurveFixed(attitude([0, 0, 0, 0, 0, 0], [...quarter, 0, 0, 0, 1])), false);
  });
});

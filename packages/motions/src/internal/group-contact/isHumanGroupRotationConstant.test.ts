import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isHumanGroupRotationConstant } from "./isHumanGroupRotationConstant";

describe("isHumanGroupRotationConstant", () => {
  test("accepts a single held key", () => {
    assert.equal(isHumanGroupRotationConstant({ times: [2], width: 3, degree: 0, coefficients: [0.1, 0.2, 0.3] }), true);
  });

  test("accepts one cubic cell whose components keep only their constant terms", () => {
    const one = (coefficients: number[]): IAutoMovieMotionHumanPreparedCurve => ({
      times: [0, 1],
      width: 3,
      degree: 3,
      coefficients,
    });
    assert.equal(isHumanGroupRotationConstant(one([0.4, 0, 0, 0, -0.1, 0, 0, 0, 0, 0, 0, 0])), true);
    assert.equal(isHumanGroupRotationConstant(one([0.4, 1e-12, 0, 0, -0.1, 0, 0, 0, 0, 0, 0, 0])), false);
    assert.equal(isHumanGroupRotationConstant(one([0.4, 0, 0, 0])), false);
  });

  test("accepts several cells only with zero polynomials and one origin up to sign", () => {
    const several = (origins: number[] | undefined, coefficients: number[] = new Array(12).fill(0)) => ({
      times: [0, 1, 2],
      width: 3 as const,
      degree: 1 as const,
      coefficients,
      ...(origins === undefined ? {} : { origins }),
    });
    const q: number[] = [0, 0.6, 0, 0.8];
    assert.equal(isHumanGroupRotationConstant(several([...q, ...q])), true);
    // q and -q are the same rotation.
    assert.equal(isHumanGroupRotationConstant(several([...q, ...q.map((value) => -value)])), true);
    assert.equal(isHumanGroupRotationConstant(several([...q, 0, 0.8, 0, 0.6])), false);
    assert.equal(isHumanGroupRotationConstant(several(undefined)), false);
    const moving: number[] = new Array(12).fill(0);
    moving[1] = 0.5;
    assert.equal(isHumanGroupRotationConstant(several([...q, ...q], moving)), false);
  });
});

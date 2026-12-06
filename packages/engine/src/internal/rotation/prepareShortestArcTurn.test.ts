import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { prepareShortestArcTurn } from "./prepareShortestArcTurn";

const near = (q: IAutoMovieQuaternion, expected: IAutoMovieQuaternion): void => {
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(q[key] - expected[key]) <= 2e-16, `${key}: ${q[key]}`);
};

describe("prepareShortestArcTurn", () => {
  test("turns +X onto +Y by a quarter turn about +Z", () => {
    near(prepareShortestArcTurn({ x: 1, y: 0, z: 0 })({ x: 0, y: 1, z: 0 }), {
      x: 0,
      y: 0,
      z: Math.SQRT1_2,
      w: Math.SQRT1_2,
    });
  });

  test("returns the identity for the same direction", () => {
    assert.deepEqual(prepareShortestArcTurn({ x: 0, y: 1, z: 0 })({ x: 0, y: 1, z: 0 }), {
      x: 0,
      y: 0,
      z: 0,
      w: 1,
    });
  });

  test("half-turns an opposite +X about +X x +Y", () => {
    // |from.x| >= 0.9 selects the +Y helper, so the axis is +Z.
    near(prepareShortestArcTurn({ x: 1, y: 0, z: 0 })({ x: -1, y: 0, z: 0 }), {
      x: 0,
      y: 0,
      z: 1,
      w: 0,
    });
  });

  test("half-turns an opposite +Y about +Y x +X", () => {
    // |from.x| < 0.9 selects the +X helper, so the axis is -Z.
    near(prepareShortestArcTurn({ x: 0, y: 1, z: 0 })({ x: 0, y: -1, z: 0 }), {
      x: 0,
      y: 0,
      z: -1,
      w: 0,
    });
  });
});

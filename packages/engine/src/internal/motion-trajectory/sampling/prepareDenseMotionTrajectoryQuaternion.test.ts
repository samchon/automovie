import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionTrajectoryDenseStep } from "./IMotionTrajectoryDenseStep";
import { prepareDenseMotionTrajectoryQuaternion } from "./prepareDenseMotionTrajectoryQuaternion";

const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const step = (q: IAutoMovieQuaternion | null, turns: IAutoMovieVector3[]): IMotionTrajectoryDenseStep => ({
  time: 0,
  h: 1,
  x: [],
  terms: [],
  q,
  turns,
});
const near = (actual: IAutoMovieQuaternion | null, expected: IAutoMovieQuaternion): void => {
  assert.ok(actual !== null);
  for (const key of ["x", "y", "z", "w"] as const)
    assert.ok(Math.abs(actual[key] - expected[key]) < 1e-15, `${key} ${actual[key]}`);
};

describe("prepareDenseMotionTrajectoryQuaternion", (): void => {
  const end: IAutoMovieQuaternion = { x: 0, y: 1, z: 0, w: 0 };
  // The rotation-vector curve u (pi/2, 0, 0) turns the step's start attitude about +X.
  const read = prepareDenseMotionTrajectoryQuaternion(
    [step({ x: 0, y: 0, z: 0, w: 1 }, [{ x: Math.PI / 2, y: 0, z: 0 }, zero, zero, zero]), step(null, [])],
    end,
  );

  test("turns the step's start attitude by its rotation-vector curve", (): void => {
    near(read({ index: 0, u: 1 }), { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 });
    near(read({ index: 0, u: 0.5 }), { x: Math.sin(Math.PI / 8), y: 0, z: 0, w: Math.cos(Math.PI / 8) });
  });

  test("keeps the start attitude where the curve has not turned", (): void => {
    assert.deepEqual(read({ index: 0, u: 0 }), { x: 0, y: 0, z: 0, w: 1 });
  });

  test("has no attitude on a step without one and the end attitude past the steps", (): void => {
    assert.equal(read({ index: 1, u: 0.5 }), null);
    assert.equal(read(undefined), end);
  });
});

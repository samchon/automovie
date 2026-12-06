import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareMotionTrajectoryRotationCurve } from "./prepareMotionTrajectoryRotationCurve";
import { prepareMotionTrajectoryRotationCurveDerivative } from "./prepareMotionTrajectoryRotationCurveDerivative";

describe("prepareMotionTrajectoryRotationCurveDerivative", (): void => {
  const terms: readonly IAutoMovieVector3[] = [
    { x: 1, y: -2, z: 0.5 },
    { x: 3, y: 0.25, z: -1 },
    { x: -2, y: 4, z: 2 },
    { x: 0.5, y: 1, z: -3 },
    { x: 1.5, y: -0.5, z: 2 },
  ];

  test("is the first coefficient over h at the step's start", (): void => {
    // d/du of u (a + ...) at u = 0 is a + b, scaled to seconds by 1 / h.
    const rate = prepareMotionTrajectoryRotationCurveDerivative(terms.slice(0, 4), 2);
    assert.deepEqual(rate(0), { x: 2, y: -0.875, z: -0.25 });
  });

  test("matches a central difference of the curve per second", (): void => {
    const h: number = 0.25;
    const read = prepareMotionTrajectoryRotationCurve(terms);
    const rate = prepareMotionTrajectoryRotationCurveDerivative(terms, h);
    for (const u of [0.2, 0.5, 0.9]) {
      const step: number = 1e-6;
      const ahead: IAutoMovieVector3 = read(u + step);
      const behind: IAutoMovieVector3 = read(u - step);
      const value: IAutoMovieVector3 = rate(u);
      for (const key of ["x", "y", "z"] as const)
        assert.ok(Math.abs((ahead[key] - behind[key]) / (2 * step * h) - value[key]) <= 1e-7);
    }
  });
});

import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readMotionTrajectoryRotationVectorRate } from "./readMotionTrajectoryRotationVectorRate";

describe("readMotionTrajectoryRotationVectorRate", (): void => {
  test("passes the rate through where either block is absent", (): void => {
    const w: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    assert.equal(readMotionTrajectoryRotationVectorRate(undefined, w), w);
    assert.equal(readMotionTrajectoryRotationVectorRate(w, undefined), undefined);
  });

  test("leaves a rate parallel to the rotation vector unchanged", (): void => {
    // r x w = 0, so both Bernoulli brackets vanish.
    assert.deepEqual(
      readMotionTrajectoryRotationVectorRate({ x: 0, y: 0, z: 2 }, { x: 0, y: 0, z: 5 }),
      { x: 0, y: 0, z: 5 },
    );
  });

  test("adds r x w / 2 and r x (r x w) / 12 for a perpendicular rate", (): void => {
    // r = (0,0,1), w = (1,0,0): r x w = (0,1,0); r x (r x w) = (-1,0,0).
    assert.deepEqual(
      readMotionTrajectoryRotationVectorRate({ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }),
      { x: 1 - 1 / 12, y: 0.5, z: 0 },
    );
  });
});

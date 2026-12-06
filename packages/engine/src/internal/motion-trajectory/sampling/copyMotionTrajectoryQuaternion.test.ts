import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { copyMotionTrajectoryQuaternion } from "./copyMotionTrajectoryQuaternion";

describe("copyMotionTrajectoryQuaternion", (): void => {
  test("returns an equal quaternion that the caller may change freely", (): void => {
    const q: IAutoMovieQuaternion = { x: 0.5, y: -0.5, z: 0.5, w: 0.5 };
    const copy: IAutoMovieQuaternion | null = copyMotionTrajectoryQuaternion(q);
    assert.deepEqual(copy, q);
    copy!.x = 9;
    assert.equal(q.x, 0.5);
  });

  test("keeps an absent orientation null", (): void => {
    assert.equal(copyMotionTrajectoryQuaternion(null), null);
  });
});

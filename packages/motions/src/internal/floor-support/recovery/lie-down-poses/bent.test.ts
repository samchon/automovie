import type { IAutoMovieMotionHumanLieDown } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { bent } from "./bent";

describe("bent", () => {
  test("adds each side bend to the spine's and the chest's abduction and keeps the rest", () => {
    const pose: IAutoMovieMotionHumanLieDown.IPose = {
      pitch: 80,
      roll: 5,
      joints: { spine: [10, 2, 3], chest: [4, -1, 6], leftUpperArm: [30, 10, 0] },
    };
    assert.deepEqual(bent(pose, [-8, -12]), {
      pitch: 80,
      roll: 5,
      joints: { spine: [10, -6, 3], chest: [4, -13, 6], leftUpperArm: [30, 10, 0] },
    });
  });

  test("bends a trunk whose spine and chest are not keyed from neutral", () => {
    const pose: IAutoMovieMotionHumanLieDown.IPose = { pitch: 0, roll: 0, joints: {} };
    assert.deepEqual(bent(pose, [5, 7]).joints, { spine: [0, 5, 0], chest: [0, 7, 0] });
  });
});

import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMoviePose,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePosedHumanArmClearance } from "./preparePosedHumanArmClearance";

describe("arm clearance pose placement", () => {
  it("replaces one arm's existing joint axes in place within the sparse order", () => {
    const pose: IAutoMoviePose = {
      skeleton: "sparse clearance pose",
      root: null,
      compression: 0.02,
      joints: [
        { bone: "leftHand", flexion: 3, abduction: null, twist: null },
        { bone: "rightLowerArm", flexion: 8, abduction: null, twist: 4 },
        { bone: "leftUpperArm", flexion: 2, abduction: 1, twist: null },
        { bone: "chest", flexion: 5, abduction: null, twist: 6 },
      ],
    };
    const arm: IAutoMovieMotionHumanArmClearance.IArm = {
      upper: [12, 14, -3],
      lower: [25, 0, 7],
      hand: [-9, 11, 8],
    };

    const placed: IAutoMoviePose = preparePosedHumanArmClearance("left")(
      pose,
      arm,
    );

    assert.deepEqual(placed, {
      skeleton: "sparse clearance pose",
      root: null,
      compression: 0.02,
      joints: [
        { bone: "leftHand", flexion: -9, abduction: 11, twist: 8 },
        { bone: "rightLowerArm", flexion: 8, abduction: null, twist: 4 },
        { bone: "leftUpperArm", flexion: 12, abduction: 14, twist: -3 },
        { bone: "chest", flexion: 5, abduction: null, twist: 6 },
      ],
    });
    assert.equal(pose.joints[0]?.flexion, 3);
    assert.equal(pose.joints[2]?.abduction, 1);
  });
});

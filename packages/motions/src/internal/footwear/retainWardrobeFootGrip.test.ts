import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { retainWardrobeFootGrip } from "./retainWardrobeFootGrip";

describe("retainWardrobeFootGrip", () => {
  it("continues the displayed closure on the carrying hand", () => {
    const goal: IAutoMovieHumanDigitGoal = {
      point: { x: 0, y: 1, z: 0 },
      surface: "pad",
    };
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {
        leftThumbProximal: [25, 0, 0],
        leftThumbDistal: [25, 0, 0],
        leftHand: [5, 0, 0],
        rightThumbProximal: [10, 0, 0],
      },
      digits: { leftThumb: goal, rightThumb: goal },
      limbs: {},
    };
    const pose: IAutoMoviePose = {
      skeleton: "test",
      root: null,
      joints: [
        { bone: "leftThumbMetacarpal", flexion: -4, abduction: null, twist: null },
        { bone: "leftThumbProximal", flexion: 1, abduction: null, twist: null },
        { bone: "leftHand", flexion: -20, abduction: null, twist: null },
        { bone: "rightThumbProximal", flexion: 20, abduction: null, twist: null },
      ],
    };

    const retained: IAutoMovieMotionHumanPosture = retainWardrobeFootGrip(
      posture,
      pose,
      "left",
    );

    assert.deepEqual(retained.joints, {
      leftThumbMetacarpal: [-4, 0, 0],
      leftThumbProximal: [1, 0, 0],
      leftHand: [5, 0, 0],
      rightThumbProximal: [10, 0, 0],
    });
    assert.deepEqual(retained.digits, { rightThumb: goal });
    assert.deepEqual(posture.joints.leftThumbProximal, [25, 0, 0]);
    assert.equal(posture.digits?.leftThumb, goal);
  });
});

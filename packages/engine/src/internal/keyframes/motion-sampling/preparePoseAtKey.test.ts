import type { IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { preparePoseAtKey } from "./preparePoseAtKey";

describe("preparePoseAtKey", () => {
  test("reads a key's pose under the motion's skeleton and leaves the key unchanged", () => {
    const key: IAutoMovieKeyframe = {
      time: 0,
      easing: "linear",
      bezier: null,
      expression: null,
      pose: {
        skeleton: "stale",
        joints: [{ bone: "neck", flexion: 10, abduction: null, twist: null }],
        root: null,
      },
    };
    const motion: IAutoMovieMotion = {
      id: "nod",
      skeleton: "human",
      duration: 0,
      loop: "none",
      keyframes: [key],
    };
    assert.deepEqual(preparePoseAtKey(motion)(key), {
      skeleton: "human",
      joints: key.pose.joints,
      root: null,
    });
    assert.equal(key.pose.skeleton, "stale");
  });
});

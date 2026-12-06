import type { IAutoMovieJointPose, IAutoMovieKeyframe, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSampleJointAngle } from "./prepareSampleJointAngle";

function key(time: number, joints: IAutoMovieJointPose[]): IAutoMovieKeyframe {
  return { time, easing: "linear", bezier: null, expression: null, pose: { skeleton: "human", root: null, joints } };
}

function neck(flexion: number | null): IAutoMovieJointPose {
  return { bone: "neck", flexion, abduction: null, twist: null };
}

describe("prepareSampleJointAngle", () => {
  const motion: IAutoMovieMotion = {
    id: "nod",
    skeleton: "human",
    duration: 2,
    loop: "none",
    keyframes: [key(0, [neck(4), neck(0)]), key(2, [neck(20)])],
  };

  test("reads the first duplicate at a key and lerps from the last one inside a segment", () => {
    const flexion = prepareSampleJointAngle(motion, "neck", "flexion");
    assert.equal(flexion(0), 4);
    assert.equal(flexion(1), 10);
    assert.equal(flexion(2), 20);
    assert.equal(flexion(5), 20);
  });

  test("reads an unset axis or an absent bone as 0", () => {
    assert.equal(prepareSampleJointAngle(motion, "neck", "twist")(1), 0);
    assert.equal(prepareSampleJointAngle(motion, "head", "flexion")(0), 0);
  });
});

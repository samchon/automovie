import type { IAutoMovieJointPose, IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMorphTargetWeights } from "./prepareMorphTargetWeights";

function pose(...joints: IAutoMovieJointPose[]): IAutoMoviePose {
  return { skeleton: "human", root: null, joints };
}

// The bulge follows elbow flexion from 0 at 0 degrees to 1 at 90 degrees.
const WEIGHTS = prepareMorphTargetWeights([
  { name: "smile" },
  { name: "bulge", driver: { bone: "leftLowerArm", axis: "flexion", curve: { points: [{ source: 0, output: 0 }, { source: 90, output: 1 }] } } },
  { name: "held", driver: null },
]);

describe("prepareMorphTargetWeights", () => {
  test("reads each driven weight from its bone's axis and leaves undriven targets unweighted", () => {
    assert.deepEqual(WEIGHTS(pose({ bone: "leftLowerArm", flexion: 45, abduction: null, twist: null })), [undefined, 0.5, undefined]);
  });

  test("holds the curve's ends outside its sources", () => {
    assert.deepEqual(WEIGHTS(pose({ bone: "leftLowerArm", flexion: 120, abduction: null, twist: null }))[1], 1);
    assert.deepEqual(WEIGHTS(pose({ bone: "leftLowerArm", flexion: -10, abduction: null, twist: null }))[1], 0);
  });

  test("reads an absent joint or a null angle as zero", () => {
    assert.equal(WEIGHTS(pose())[1], 0);
    assert.equal(WEIGHTS(pose({ bone: "leftLowerArm", flexion: null, abduction: 30, twist: null }))[1], 0);
    assert.equal(WEIGHTS(pose({ bone: "rightLowerArm", flexion: 90, abduction: null, twist: null }))[1], 0);
  });
});

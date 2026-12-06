import type { IAutoMovieJointPose, IAutoMoviePose } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSeedChainTwist } from "./prepareSeedChainTwist";

function pose(joints: IAutoMovieJointPose[]): IAutoMoviePose {
  return { skeleton: "rig", root: null, joints };
}

describe("prepareSeedChainTwist", () => {
  const read = prepareSeedChainTwist("leftLowerArm");
  const seed = { swivel: 0.4, branch: 1 };

  test("records the mid bone's chosen twist on a copy of the seed", () => {
    const twisted = read(seed, pose([
      { bone: "leftUpperArm", flexion: 10, abduction: null, twist: 30 },
      { bone: "leftLowerArm", flexion: 90, abduction: null, twist: -15 },
    ]));
    assert.deepEqual(twisted, { swivel: 0.4, branch: 1, twist: -15 });
    assert.deepEqual(seed, { swivel: 0.4, branch: 1 });
  });

  test("keeps the seed itself where the mid bone has no twist", () => {
    assert.equal(read(seed, pose([{ bone: "leftLowerArm", flexion: 90, abduction: null, twist: null }])), seed);
    assert.equal(read(seed, pose([{ bone: "leftUpperArm", flexion: 0, abduction: null, twist: 5 }])), seed);
  });

  test("keeps no seed as none", () => {
    assert.equal(read(null, pose([{ bone: "leftLowerArm", flexion: 0, abduction: null, twist: 5 }])), null);
  });
});

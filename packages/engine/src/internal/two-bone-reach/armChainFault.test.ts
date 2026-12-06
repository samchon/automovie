import type { AutoMovieHumanoidBone, IAutoMovieBone, IAutoMovieJointAxes, IAutoMovieSkeleton, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { armChainFault } from "./armChainFault";

function bone(name: AutoMovieHumanoidBone, parent: AutoMovieHumanoidBone | null, translation: IAutoMovieVector3): IAutoMovieBone {
  return { bone: name, parent, rest: { translation, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } }, constraint: null };
}

// A left forearm resting along +x.
const SKELETON: IAutoMovieSkeleton = {
  id: "arm",
  bones: [bone("leftLowerArm", null, { x: 0, y: 0, z: 0 }), bone("leftHand", "leftLowerArm", { x: 0.25, y: 0, z: 0 })],
};

// An orthogonal elbow basis with the given flexion and twist axes.
function axes(flexion: IAutoMovieVector3, twist: IAutoMovieVector3): Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>> {
  return { leftLowerArm: { flexion, abduction: { x: 0, y: 1, z: 0 }, twist } };
}

const ALONG = axes({ x: -2, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
const ACROSS = axes({ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 });

describe("armChainFault", () => {
  test("reports an elbow whose flexion axis lies along the forearm", () => {
    const fault = armChainFault(SKELETON, "left", ALONG)!;
    assert.equal(fault.side, "left");
    assert.equal(fault.bone, "leftLowerArm");
    assert.ok(fault.reason.startsWith("leftLowerArm cannot bend this arm"));
  });

  test("admits a flexion axis off the forearm", () => {
    assert.equal(armChainFault(SKELETON, "left", ACROSS), null);
  });

  test("has nothing to report without a hand under the forearm or a usable hinge", () => {
    assert.equal(armChainFault(SKELETON, "right", ALONG), null);
    assert.equal(armChainFault({ ...SKELETON, bones: [SKELETON.bones[0]!, bone("leftHand", "leftLowerArm", { x: 0, y: 0, z: 0 })] }, "left", ALONG), null);
    assert.equal(armChainFault(SKELETON, "left", {}), null);
  });
});

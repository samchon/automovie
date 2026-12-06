import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { prepareCorrectFrame } from "./prepareCorrectFrame";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const unit = { x: 1, y: 1, z: 1 };
function bone(name: string, parent: string | null, y: number, x: number = 0) {
  return { bone: name, parent, rest: { translation: { x, y, z: 0 }, rotation: identity, scale: unit }, constraint: null };
}
function skeleton(id: string, bones: ReturnType<typeof bone>[]) {
  return { id, bones } as never as IAutoMovieSkeleton;
}
const leg = (id: string) => skeleton(id, [bone("hips", null, 1), bone("leftUpperLeg", "hips", -0.1, 0.1), bone("leftLowerLeg", "leftUpperLeg", -0.45), bone("leftFoot", "leftLowerLeg", -0.45)]);

describe("prepareCorrectFrame", () => {
  const s = leg("s");
  const chain = { upper: "leftUpperLeg", lower: "leftLowerLeg", effector: "leftFoot" };
  const correct = prepareCorrectFrame({
    effectors: [{ effector: "leftFoot", bone: 0, chain }] as never,
    skeleton: s,
    topology: indexSkeletonTopology(s),
    jointAxes: {},
    restFrames: {},
  } as never);
  const keyframe = { time: 0, pose: { skeleton: "s", root: null, joints: [] } };
  test("returns the keyframe untouched without pins", () => {
    const corrected = correct({ keyframe, pins: [] } as never);
    assert.equal(corrected.keyframe, keyframe);
    assert.deepEqual(corrected.residuals, []);
  });
});

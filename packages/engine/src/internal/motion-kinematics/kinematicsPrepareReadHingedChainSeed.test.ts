import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { kinematicsPrepareHingedChainAt } from "./kinematicsPrepareHingedChainAt";
import { kinematicsPrepareReadHingedChainSeed } from "./kinematicsPrepareReadHingedChainSeed";

const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
function rest(z: number): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z }, rotation: AutoMovieEngineQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } };
}
const skeleton: IAutoMovieSkeleton = {
  id: "hinged-chain-seed",
  bones: [
    { bone: "rightUpperArm", parent: null, rest: rest(0), constraint: { flexion: { min: -180, max: 180 }, abduction: { min: -90, max: 90 }, twist: { min: -180, max: 180 } } },
    { bone: "rightLowerArm", parent: "rightUpperArm", rest: rest(1), constraint: { flexion: { min: -170, max: 170 }, abduction: null, twist: null } },
    { bone: "rightHand", parent: "rightLowerArm", rest: rest(1), constraint: { flexion: { min: -70, max: 70 }, abduction: { min: -30, max: 30 }, twist: null } },
  ],
};
const topology = indexSkeletonTopology(skeleton);
function request(target: IAutoMovieVector3): IAutoMovieFitChainToTargetProps {
  return {
    skeleton,
    pose: { skeleton: skeleton.id, root: null, joints: [] },
    chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
    target,
    topology,
    jointAxes: { rightUpperArm: axes, rightLowerArm: axes, rightHand: axes },
  };
}
function joint(joints: readonly IAutoMovieJointPose[], bone: string): IAutoMovieJointPose {
  return joints.find((entry) => entry.bone === bone)!;
}

describe("kinematicsPrepareReadHingedChainSeed", () => {
  test("reads back the swivel and branch a chain was placed at", () => {
    const source = request({ x: 0, y: 0, z: 2 });
    const placer = kinematicsPrepareHingedChainAt(source, prepareChainFit(source));
    const read = kinematicsPrepareReadHingedChainSeed(source);
    const target = { x: 0.4, y: 0.3, z: 1.1 };
    for (const [swivel, branch] of [[0, 0], [35, 0], [-60, 1], [110, 1]] as const) {
      const placed = placer.place(request(target), swivel, branch);
      assert.ok(placed !== null && placed.clamped === false);
      const seed = read(target, joint(placed.pose.joints, "rightUpperArm"), joint(placed.pose.joints, "rightLowerArm"));
      assert.ok(seed !== null);
      assert.equal(seed.branch, branch);
      assert.ok(nclose(seed.swivel, swivel, 1e-6));
    }
  });
});

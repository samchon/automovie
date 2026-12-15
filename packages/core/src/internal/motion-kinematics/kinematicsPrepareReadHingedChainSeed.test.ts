import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieSeededChainFit,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { prepareChainFitWorkspace } from "../motion-chain/prepareChainFitWorkspace";
import { prepareSolveChainFit } from "../motion-chain/prepareSolveChainFit";
import { readFittedChainSeed } from "../motion-chain/readFittedChainSeed";
import { kinematicsPrepareHingedChainAt } from "./kinematicsPrepareHingedChainAt";
import { kinematicsPrepareReadHingedChainSeed } from "./kinematicsPrepareReadHingedChainSeed";

const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
function rest(z: number): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z }, rotation: AutoMovieCoreQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } };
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
    const workspace = prepareChainFitWorkspace(source);
    const read = kinematicsPrepareReadHingedChainSeed(source);
    const target = { x: 0.4, y: 0.3, z: 1.1 };
    for (const [swivel, branch] of [[0, 0], [35, 0], [-60, 1], [110, 1]] as const) {
      const placed = placer.place(request(target), swivel, branch);
      assert.ok(placed !== null && placed.clamped === false);
      const seed = read(target, joint(placed.pose.joints, "rightUpperArm"), joint(placed.pose.joints, "rightLowerArm"));
      assert.ok(seed !== null);
      assert.equal(seed.branch, branch);
      assert.ok(nclose(seed.swivel, swivel, 1e-6));
      const recovered = readFittedChainSeed(workspace, placed.pose, target);
      assert.ok(recovered !== null);
      assert.equal(recovered.branch, branch);
      assert.ok(nclose(recovered.swivel, swivel, 1e-6));
    }
  });

  test("reports an undefined target axis", () => {
    const source = request({ x: 0, y: 0, z: 0 });
    const solve = prepareSolveChainFit(prepareChainFitWorkspace(source));
    assert.equal(solve(source.target).unseeded, "target");
  });

  function solveElbow(constraint: IAutoMovieJointConstraint | null): IAutoMovieSeededChainFit {
    const source = request({ x: 0, y: -1, z: 1 });
    const rig: IAutoMovieSkeleton = {
      ...skeleton,
      bones: skeleton.bones.map((bone) =>
        bone.bone === "rightLowerArm" ? { ...bone, constraint } : bone,
      ),
    };
    return prepareSolveChainFit(prepareChainFitWorkspace({
      ...source,
      skeleton: rig,
      topology: indexSkeletonTopology(rig),
    }))(source.target);
  }

  test("uses the default elbow hinge without a range override", () => {
    const answer: IAutoMovieSeededChainFit = solveElbow(null);
    assert.ok(answer.seed !== null);
    assert.ok(nclose(joint(answer.pose.joints, "rightLowerArm").flexion!, 90, 1e-6));
  });

  test("refuses a hinge seed when the middle joint allows abduction", () => {
    const answer: IAutoMovieSeededChainFit = solveElbow({
      flexion: { min: 0, max: 150 },
      abduction: { min: -30, max: 30 },
      twist: { min: -90, max: 90 },
    });
    assert.equal(answer.seed, null);
    assert.equal(answer.unseeded, "hinge");
  });

  test("retains the reason when the authored bend beats a clamped hinge", () => {
    // A fixed upper arm points along +z. A positive x hinge can only move
    // the hand toward -y. At (0,1,1) the straight pose misses by sqrt(2),
    // less than the two metres missed by the length-derived 90 degree bend.
    const constrained: IAutoMovieSkeleton = {
      ...skeleton,
      bones: skeleton.bones.map((bone) => {
        if (bone.bone === "rightHand") return bone;
        return {
          ...bone,
          constraint: {
            flexion: bone.bone === "rightLowerArm" ? { min: 0, max: 140 } : null,
            abduction: null,
            twist: null,
          },
        };
      }),
    };
    const source = request({ x: 0, y: 1, z: 1 });
    const workspace = prepareChainFitWorkspace({
      ...source,
      skeleton: constrained,
      topology: indexSkeletonTopology(constrained),
    });
    const result = prepareSolveChainFit(workspace)(source.target);
    assert.equal(result.seed, null);
    assert.equal(result.unseeded, "alternative");
    assert.ok(nclose(workspace.effector(result.pose).worldPosition.z, 2, 1e-9));
  });
});

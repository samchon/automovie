import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;

import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { kinematicsPrepareFitHingedChainCandidate } from "./kinematicsPrepareFitHingedChainCandidate";

const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
function rest(z: number): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z }, rotation: AutoMovieGeometryQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } };
}
const skeleton: IAutoMovieSkeleton = {
  id: "hinged-chain-candidate",
  bones: [
    { bone: "rightUpperArm", parent: null, rest: rest(0), constraint: { flexion: { min: -90, max: 170 }, abduction: { min: -80, max: 80 }, twist: { min: -90, max: 90 } } },
    { bone: "rightLowerArm", parent: "rightUpperArm", rest: rest(1), constraint: { flexion: { min: 0, max: 145 }, abduction: null, twist: null } },
    { bone: "rightHand", parent: "rightLowerArm", rest: rest(1), constraint: { flexion: { min: -70, max: 70 }, abduction: { min: -30, max: 30 }, twist: null } },
  ],
};
const source: Omit<IAutoMovieFitChainToTargetProps, "target"> = {
  skeleton,
  pose: { skeleton: skeleton.id, root: null, joints: [] },
  chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
  topology: indexSkeletonTopology(skeleton),
  jointAxes: { rightUpperArm: axes, rightLowerArm: axes, rightHand: axes },
};

describe("kinematicsPrepareFitHingedChainCandidate", () => {
  const workspace = prepareChainFit(source);
  const fit = kinematicsPrepareFitHingedChainCandidate(source, workspace.prepared!, axes, undefined, workspace.rig);

  test("bends a reachable target's hinge by the law of cosines", () => {
    for (const target of [{ x: 0.9, y: 0, z: 1.2 }, { x: 0, y: 1.2, z: 0.9 }, { x: -0.6, y: 0.48, z: 1.296 }]) {
      const distance = Math.hypot(target.x, target.y, target.z);
      const expected = 180 - (Math.acos((2 - distance * distance) / 2) * 180) / Math.PI;
      const candidate = fit({ target });
      assert.ok(candidate !== null);
      assert.equal(candidate.lower.bone, "rightLowerArm");
      assert.ok(nclose(Math.abs(candidate.lower.flexion!), expected, 1e-6));
      assert.ok((candidate.shortfall ?? 0) === 0);
    }
  });

  test("straightens toward a target beyond reach and reports its excess length", () => {
    const candidate = fit({ target: { x: 0, y: 0, z: 2.5 } });
    assert.ok(candidate !== null);
    assert.ok(nclose(candidate.lower.flexion ?? 0, 0, 1e-6));
    assert.ok(nclose(candidate.shortfall!, 0.5, 1e-9));
  });
});

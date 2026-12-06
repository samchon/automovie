import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareHingedChainSource } from "../hinged-arm-fit/prepareHingedChainSource";
import { prepareHingedChainPlace } from "./prepareHingedChainPlace";
import { prepareHingedChainPosed } from "./prepareHingedChainPosed";

const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
function rest(z: number): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z }, rotation: AutoMovieEngineQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } };
}
const skeleton: IAutoMovieSkeleton = {
  id: "hinged-chain-place",
  bones: [
    { bone: "rightUpperArm", parent: null, rest: rest(0), constraint: { flexion: { min: -180, max: 180 }, abduction: { min: -90, max: 90 }, twist: { min: -180, max: 180 } } },
    { bone: "rightLowerArm", parent: "rightUpperArm", rest: rest(1), constraint: { flexion: { min: 0, max: 10 }, abduction: null, twist: null } },
    { bone: "rightHand", parent: "rightLowerArm", rest: rest(1), constraint: null },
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

describe("prepareHingedChainPlace", () => {
  const prepared = prepareHingedChainSource(request({ x: 0, y: 0, z: 2 }))!;
  const place = prepareHingedChainPlace(prepared, prepareHingedChainPosed(prepared), prepared.rig.proximal);

  test("reports a target beyond the straight chain by its excess length", () => {
    const target = { x: 0, y: 0, z: 2.25 };
    const placed = place(request(target), prepared.at(target)!, 0, 0);
    assert.ok(nclose(placed.shortfall, 0.25, 1e-9));
    assert.equal(placed.blocked, 0);
  });

  test("stops a hinge at its range end and reports the span it misses by", () => {
    // Distance 1.5 asks the elbow for about 82.8 degrees; its range ends at 10.
    // The swivel stops the bend there, so the range clamps nothing further and
    // the chain spans 2 cos 5° instead.
    const target = { x: 0.9, y: 0, z: 1.2 };
    const placed = place(request(target), prepared.at(target)!, 0, 0);
    assert.equal(placed.clamped, false);
    const lower = placed.pose.joints.find((joint) => joint.bone === "rightLowerArm")!;
    assert.ok(nclose(Math.abs(lower.flexion!), 10, 1e-9));
    assert.ok(nclose(placed.shortfall, 2 * Math.cos((5 * Math.PI) / 180) - 1.5, 1e-9));
  });
});

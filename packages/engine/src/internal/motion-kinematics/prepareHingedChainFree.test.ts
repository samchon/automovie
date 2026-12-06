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
import { prepareHingedChainFree } from "./prepareHingedChainFree";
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
  id: "hinged-chain-free",
  bones: [
    { bone: "rightUpperArm", parent: null, rest: rest(0), constraint: { flexion: { min: -90, max: 170 }, abduction: { min: -80, max: 80 }, twist: { min: -90, max: 90 } } },
    // The elbow admits both bend senses, so neither branch stops at a range end.
    { bone: "rightLowerArm", parent: "rightUpperArm", rest: rest(1), constraint: { flexion: { min: -145, max: 145 }, abduction: null, twist: null } },
    { bone: "rightHand", parent: "rightLowerArm", rest: rest(1), constraint: { flexion: { min: -70, max: 70 }, abduction: { min: -30, max: 30 }, twist: null } },
  ],
};
const topology = indexSkeletonTopology(skeleton);
function request(target: IAutoMovieVector3, rotate: boolean): IAutoMovieFitChainToTargetProps {
  return {
    skeleton,
    pose: { skeleton: skeleton.id, root: null, joints: [] },
    chain: { upper: "rightUpperArm", lower: "rightLowerArm", effector: "rightHand" },
    target,
    topology,
    jointAxes: { rightUpperArm: axes, rightLowerArm: axes, rightHand: axes },
    ...(rotate ? { effectorRotation: AutoMovieEngineQuaternion.prepareAxisAngle(axes.abduction)(25) } : {}),
  };
}

describe("prepareHingedChainFree", () => {
  const target = { x: 0.9, y: 0, z: 1.2 };
  const bend = 180 - (Math.acos((2 - 1.5 * 1.5) / 2) * 180) / Math.PI;

  test("bends both branches by the law of cosines, in opposite senses", () => {
    const props = request(target, true);
    const prepared = prepareHingedChainSource(props)!;
    const free = prepareHingedChainFree(props, prepared, prepareHingedChainPosed(prepared));
    const at = prepared.at(target)!;
    const near = free(at, 20, 0);
    const far = free(at, 20, 1);
    assert.ok(nclose(Math.abs(near.lower.flexion!), bend, 1e-9));
    assert.ok(nclose(Math.abs(far.lower.flexion!), bend, 1e-9));
    assert.ok(Math.sign(near.lower.flexion!) !== Math.sign(far.lower.flexion!));
    assert.ok(near.effector !== null && near.charts.effector !== null);
  });

  test("reads no end joint without a requested rotation", () => {
    const props = request(target, false);
    const prepared = prepareHingedChainSource(props)!;
    const free = prepareHingedChainFree(props, prepared, prepareHingedChainPosed(prepared))(prepared.at(target)!, 0, 0);
    assert.equal(free.effector, null);
    assert.equal(free.charts.effector, null);
  });
});

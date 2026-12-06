import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { kinematicsPrepareFitHingedRotationError } from "./kinematicsPrepareFitHingedRotationError";

const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
function rest(z: number): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z }, rotation: AutoMovieEngineQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } };
}
const skeleton: IAutoMovieSkeleton = {
  id: "hinged-rotation-error",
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
const workspace = prepareChainFit(source);
const identity = AutoMovieEngineQuaternion.identity();

function error(rotation: ReturnType<typeof AutoMovieEngineQuaternion.identity>): number {
  return kinematicsPrepareFitHingedRotationError(source, workspace.prepared!, axes, rotation, workspace.rig)(identity, identity);
}

describe("kinematicsPrepareFitHingedRotationError", () => {
  test("misses nothing when the end joint takes the requested rotation inside its range", () => {
    assert.ok(nclose(error(identity), 0, 1e-9));
    assert.ok(nclose(error(AutoMovieEngineQuaternion.prepareAxisAngle(axes.abduction)(25)), 0, 1e-9));
    assert.ok(nclose(error(AutoMovieEngineQuaternion.prepareAxisAngle(axes.flexion)(-60)), 0, 1e-9));
  });

  test("misses a one-axis rotation by its excess over the end joint's range", () => {
    assert.ok(nclose(error(AutoMovieEngineQuaternion.prepareAxisAngle(axes.abduction)(50)), 20, 1e-6));
    assert.ok(nclose(error(AutoMovieEngineQuaternion.prepareAxisAngle(axes.flexion)(90)), 20, 1e-6));
  });

  test("misses a twist the end joint cannot take by the whole twist", () => {
    assert.ok(nclose(error(AutoMovieEngineQuaternion.prepareAxisAngle(axes.twist)(40)), 40, 1e-6));
  });
});

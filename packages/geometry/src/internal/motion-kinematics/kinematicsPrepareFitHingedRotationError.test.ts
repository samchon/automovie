import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;

import { prepareChainFit } from "../motion-chain/prepareChainFit";
import { kinematicsPrepareFitHingedRotationError } from "./kinematicsPrepareFitHingedRotationError";
import type { IHingedRotationModel } from "./IHingedRotationModel";
import { prepareHingedRotationModel } from "./prepareHingedRotationModel";

const axes: IAutoMovieJointAxes = {
  flexion: { x: 1, y: 0, z: 0 },
  abduction: { x: 0, y: 1, z: 0 },
  twist: { x: 0, y: 0, z: 1 },
};
function rest(z: number): IAutoMovieTransform {
  return { translation: { x: 0, y: 0, z }, rotation: AutoMovieGeometryQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } };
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
const identity = AutoMovieGeometryQuaternion.identity();

function error(rotation: ReturnType<typeof AutoMovieGeometryQuaternion.identity>): number {
  return kinematicsPrepareFitHingedRotationError(source, workspace.prepared!, axes, rotation, workspace.rig)(identity, identity);
}

describe("kinematicsPrepareFitHingedRotationError", () => {
  test("a swivel branch shares its articulated lower rotation until the clamp changes it", (): void => {
    const base: IHingedRotationModel = prepareHingedRotationModel(
      source, workspace.prepared!, axes, workspace.rig,
    );
    const joint: IAutoMovieJointPose = {
      bone: "rightLowerArm", flexion: 30, abduction: 0, twist: 0,
    };
    const articulated: IAutoMovieQuaternion = base.composeLower(joint);
    let reads: number = 0;
    let compositions: number = 0;
    let clamps: number = 0;
    let limited: boolean = false;
    const model: IHingedRotationModel = {
      ...base,
      twist: null,
      composeLower(input: Parameters<IHingedRotationModel["composeLower"]>[0]): IAutoMovieQuaternion {
        ++compositions;
        return base.composeLower(input);
      },
      clampLower(input: IAutoMovieJointPose): IAutoMovieJointPose {
        ++clamps;
        if (limited) input.flexion = 10;
        return input;
      },
    };
    const score: ReturnType<typeof kinematicsPrepareFitHingedRotationError> =
      kinematicsPrepareFitHingedRotationError(
        source, workspace.prepared!, axes, identity, workspace.rig, model,
      );
    const branch: NonNullable<Parameters<typeof score>[4]> = {
      joint,
      readArticulated(): IAutoMovieQuaternion {
        ++reads;
        return articulated;
      },
      readUntwisted(): never {
        throw new Error("A non-distal joint needs no twist search.");
      },
    };
    const turn: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieGeometryQuaternion.prepareAxisAngle(axes.flexion);
    for (const angle of [65, 75, 65]) {
      const miss: number = score(identity, articulated, turn(angle), undefined, branch);
      assert.ok(nclose(miss, angle + 30 - 70, 1e-6));
    }
    limited = true;
    assert.ok(nclose(score(identity, articulated, turn(75), undefined, branch), 15, 1e-6));
    assert.equal(clamps, 4);
    assert.equal(reads, 3);
    assert.equal(compositions, 1);
    assert.equal(joint.flexion, 30);
  });

  test("misses nothing when the end joint takes the requested rotation inside its range", () => {
    assert.ok(nclose(error(identity), 0, 1e-9));
    assert.ok(nclose(error(AutoMovieGeometryQuaternion.prepareAxisAngle(axes.abduction)(25)), 0, 1e-9));
    assert.ok(nclose(error(AutoMovieGeometryQuaternion.prepareAxisAngle(axes.flexion)(-60)), 0, 1e-9));
  });

  test("misses a one-axis rotation by its excess over the end joint's range", () => {
    assert.ok(nclose(error(AutoMovieGeometryQuaternion.prepareAxisAngle(axes.abduction)(50)), 20, 1e-6));
    assert.ok(nclose(error(AutoMovieGeometryQuaternion.prepareAxisAngle(axes.flexion)(90)), 20, 1e-6));
  });

  test("misses a twist the end joint cannot take by the whole twist", () => {
    assert.ok(nclose(error(AutoMovieGeometryQuaternion.prepareAxisAngle(axes.twist)(40)), 40, 1e-6));
  });
});

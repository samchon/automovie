import {
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryTransform as Transform,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom, AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareArmPath } from "./prepareArmPath";

const upper = "rightUpperArm";
const constraint = AutoMovieHumanDefaultHumanoidRom[upper]!;
const scan = Rom.prepareScanJointRom(upper, constraint);
const compose = Joint.prepareJointToQuaternionOnBasis(
  AutoMovieGeometryHumanoidJointAxes[upper]!, AutoMovieHumanoidRestFrame[upper]);
const frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };

function skeleton(): IAutoMovieSkeleton {
  const bone = (name: AutoMovieHumanoidBone, parent: AutoMovieHumanoidBone | null, x: number, y: number): IAutoMovieBone => ({
    bone: name, parent, constraint: null,
    rest: { ...Transform.identity(), translation: { x, y, z: 0 } } });
  return { id: "reacher", bones: [
    bone("hips", null, 0, 0.9), bone(upper, "hips", -0.2, 0.5),
    bone("rightLowerArm", upper, -0.3, 0), bone("rightHand", "rightLowerArm", -0.3, 0),
  ] };
}

function key(joint: Omit<IAutoMovieJointPose, "bone">): IAutoMoviePose {
  return { skeleton: "reacher", root: null, joints: [{ bone: upper, ...joint }] };
}

function excess(joint: IAutoMovieJointPose): number {
  let most = 0;
  scan(joint, (_axis, _angle, over) => { most = Math.max(most, over); });
  return most;
}

test("an arm between two admitted shoulders stays within the shoulder's range", () => {
  const body = skeleton();
  const resolve = K.prepareResolvePose(body, AutoMovieGeometryHumanoidJointAxes, AutoMovieHumanoidRestFrame);
  const from = { flexion: 0, abduction: 0, twist: 0 }, to = { flexion: 130, abduction: 10, twist: 130 };
  const path = prepareArmPath("right", { human: true, skeleton: body,
    resolve: (pose) => K.indexResolvedBones(resolve(pose)) }, 0, 1, key(from), key(to));
  const at = (second: number) => path(second, key(from), frame).pose.joints.find(({ bone }) => bone === upper)!;
  let blended = 0, last = compose(at(0));
  for (let i = 0; i <= 96; ++i) {
    const joint = at(i / 96);
    assert.ok(excess(joint) <= Rom.ROM_TOLERANCE, `${i}: ${JSON.stringify(joint)} by ${excess(joint)}`);
    const turned = compose(joint);
    assert.ok(Q.angle(last, turned) * 96 <= path.rates.get(upper)! + 1e-9, `${i}`);
    last = turned;
    const u = i / 96;
    blended = Math.max(blended, excess({ bone: upper, flexion: 130 * u, abduction: 10 * u, twist: 130 * u }));
  }
  // The straight line through the three angles leaves the range between the same two ends.
  assert.ok(blended > 5, `${blended}`);
  assert.deepEqual(at(0), { bone: upper, ...from });
  assert.deepEqual(at(1), { bone: upper, ...to });
});

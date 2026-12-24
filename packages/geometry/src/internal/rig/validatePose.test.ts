import type { IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import { DEFAULT_HUMANOID_ROM } from "../humanoid-rom/DEFAULT_HUMANOID_ROM";
import { prepareClampJointToSkeleton } from "../joint-rom/prepareClampJointToSkeleton";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { validatePose } from "./validatePose";

test("sparse poses retain independent ROM, membership and scalar findings", () => {
  const skeleton: IAutoMovieSkeleton = { id: "actor", bones: [
    { bone: "leftFoot", parent: "hips", rest: Transform.identity(), constraint: {
      flexion: { min: -5, max: 5 }, twist: null, abduction: null,
    } },
    { bone: "hips", parent: null, rest: Transform.identity(), constraint: null },
  ] };
  const foot = { bone: "leftFoot", flexion: 5, twist: null, abduction: null } as const;
  const pose = { skeleton: "actor", root: null, joints: [foot] };
  assert.ok(validatePose(pose, skeleton).success);
  const result = validatePose({ ...pose, skeleton: "wrong", joints: [
    { ...foot, flexion: 6 }, foot, { ...foot, bone: "neck", twist: 0 },
  ] }, skeleton);
  assert.ok(!result.success);
  assert.equal(result.errors.length, 4);
  assert.deepEqual(result.errors.map(({ kind, path }) => [kind, path]), [
    ["type", "$input.skeleton"],
    ["rom", "$input.joints[0].flexion"],
    ["type", "$input.joints[1].bone"],
    ["type", "$input.joints[2].bone"],
  ]);
  assert.equal(result.errors[1]!.overshoot, 1);
});

test("a joint without a range holds any angle, and one warning names all such joints", () => {
  const bone = (name: "hips" | "leftLowerLeg" | "leftFoot", parent: "hips" | "leftLowerLeg" | null) =>
    ({ bone: name, parent, rest: Transform.identity(), constraint: null });
  const skeleton: IAutoMovieSkeleton = { id: "actor", bones: [bone("hips", null), bone("leftLowerLeg", "hips"), bone("leftFoot", "leftLowerLeg")] };
  const turn = (name: "hips" | "leftLowerLeg" | "leftFoot", flexion: number | null) => ({ bone: name, flexion, abduction: null, twist: null });
  const both = validatePose({ skeleton: "actor", root: null, joints: [turn("hips", 200), turn("leftLowerLeg", 200), turn("leftFoot", 200)] }, skeleton);
  assert.ok(both.success);
  assert.deepEqual(both.warnings!.map(({ kind, path, value }) => [kind, path, value]), [["missing", "$input.joints", ["leftLowerLeg", "leftFoot"]]]);
  // The root has no joint, and an unturned joint needs no range.
  const still = validatePose({ skeleton: "actor", root: null, joints: [turn("hips", 200), turn("leftFoot", null)] }, skeleton);
  assert.ok(still.success && still.warnings === undefined);
});

test("a shoulder that states its own axes is checked against the border it is clamped to", () => {
  const { flexion, abduction, twist, ...others } = HUMANOID_JOINT_AXES.leftUpperArm!;
  const quarter = prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
  const skeleton: IAutoMovieSkeleton = { id: "actor", bones: [
    { bone: "leftUpperArm", parent: null, rest: Transform.identity(), constraint: DEFAULT_HUMANOID_ROM.leftUpperArm!, axes: {
      ...others,
      flexion: rotateVector(quarter, flexion),
      abduction: rotateVector(quarter, abduction),
      twist: rotateVector(quarter, twist),
    } },
  ] };
  const clamp = prepareClampJointToSkeleton(skeleton);
  // How far the check finds a pose outside, degrees.
  const beyond = (joint: ReturnType<typeof clamp>): number => {
    const result = validatePose({ skeleton: "actor", root: null, joints: [joint] }, skeleton);
    return result.success ? 0 : Math.max(...result.errors.map(({ overshoot }) => overshoot!));
  };
  let moved: number = 0;
  for (let bend: number = -180; bend <= 180; bend += 30)
    for (let lift: number = -80; lift <= 80; lift += 20) {
      const joint = { bone: "leftUpperArm", flexion: bend, abduction: lift, twist: 10 } as const;
      const kept = clamp(joint);
      const stays: boolean = (["flexion", "abduction", "twist"] as const).every((axis) => Math.abs(kept[axis]! - joint[axis]) < 1e-6);
      if (!stays) ++moved;
      assert.equal(beyond(joint) < 1e-6, stays, `${bend}, ${lift} lies ${beyond(joint)} outside`);
      assert.ok(beyond(kept) < 1e-6, `${bend}, ${lift} is clamped ${beyond(kept)} outside`);
    }
  assert.ok(moved > 0 && moved < 13 * 9);
});

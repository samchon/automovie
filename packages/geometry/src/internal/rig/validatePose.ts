import type {
  IAutoMovieConstraintValidation,
  IAutoMoviePose,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector as Collector } from "../../validation/AutoMovieGeometryViolationCollector";
import { prepareScanJointRom } from "../joint-rom/prepareScanJointRom";
import { prepareJointSumLimits } from "../joint-rom/prepareJointSumLimits";
import { readJointRomConstraint } from "../joint-rom/readJointRomConstraint";
import { HUMANOID_JOINT_AXES } from "../kinematics/joint-axes/HUMANOID_JOINT_AXES";
import { skeletonJointAxes } from "../kinematics/joint-axes/skeletonJointAxes";
import { prepareSwingTwistRange } from "../kinematics/swing-twist/prepareSwingTwistRange";
import { swingTwistRangeFromAxes } from "../kinematics/swing-twist/swingTwistRangeFromAxes";
import { validateTransformScalars } from "../model-validation/validateTransformScalars";

export function validatePose(
  pose: IAutoMoviePose,
  skeleton: IAutoMovieSkeleton,
): IAutoMovieConstraintValidation {
  const collector = new Collector();
  if (pose.skeleton !== skeleton.id)
    collector.push("type", "$input.skeleton", skeleton.id, pose.skeleton);
  if (pose.root) {
    validateTransformScalars({
      transform: pose.root, path: "$input.root", label: "root transform", collector,
    });
  }
  const bones = new Map(skeleton.bones.map((bone) => [bone.bone, bone]));
  const helpers = new Map(skeleton.helpers?.map((bone) => [bone.bone, bone]));
  const axes = skeletonJointAxes(skeleton, HUMANOID_JOINT_AXES);
  const seen = new Set<string>();
  const angles = ["flexion", "abduction", "twist"] as const;
  for (const [i, joint] of pose.joints.entries()) {
    const path = "$input.joints[" + i + "]";
    const bone = bones.get(joint.bone);
    if (!bone || seen.has(joint.bone))
      collector.push("type", path + ".bone", "a unique skeleton bone", joint.bone);
    seen.add(joint.bone);
    if (!bone) continue;
    const limit = readJointRomConstraint(joint.bone, bone.constraint);
    if (!limit) continue;
    // Read by the axes that the clamp reads, or the two would bound the joint differently.
    const frame = limit.swingTwist ? swingTwistRangeFromAxes(joint.bone, axes[joint.bone]) : undefined;
    const range = frame && prepareSwingTwistRange(joint.bone, frame, limit);
    prepareScanJointRom(joint.bone, limit, range)(joint, (axis, actual, excess) =>
      collector.push("rom", path + "." + axis, "within " + joint.bone + " range", actual, excess));
  }
  prepareJointSumLimits(skeleton).scan(pose.joints, ({ limit, actual, bound, excess }) =>
    collector.push("rom", "$input.joints", "a shared sum within " + bound + " degrees (limit " + limit + ")", actual, excess));
  for (const [i, joint] of (pose.helpers ?? []).entries()) {
    const path = "$input.helpers[" + i + "]";
    const bone = helpers.get(joint.bone);
    if (!bone || seen.has(joint.bone))
      collector.push("type", path + ".bone", "a unique skeleton helper", joint.bone);
    seen.add(joint.bone);
    for (const axis of angles) {
      const value = joint[axis];
      if (value === null || !bone) continue;
      const range = bone.constraint[axis];
      const excess = Math.max((range?.min ?? 0) - value, value - (range?.max ?? 0));
      if (excess > 0) collector.push("rom", path + "." + axis, "within helper range", value, excess);
    }
    for (const axis of ["x", "y", "z"] as const) {
      const translation = path + ".translation." + axis;
      if (joint.translation && bone)
        collector.range(translation, joint.translation[axis], bone.slide?.min[axis] ?? 0, bone.slide?.max[axis] ?? 0);
      const scale = path + ".scale." + axis;
      if (joint.scale && joint.scale[axis] <= 0)
        collector.push("range", scale, "a positive helper scale", joint.scale[axis]);
    }
  }
  return collector.toValidation();
}

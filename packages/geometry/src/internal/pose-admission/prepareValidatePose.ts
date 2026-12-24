import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieValidatePose,
  IAutoMovieViolationAppendRotationSink,
} from "@automovie/interface";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import type { IJointSumFault } from "../joint-rom/IJointSumFault";
import { prepareJointSumLimits } from "../joint-rom/prepareJointSumLimits";
import { prepareValidateJointRom } from "../joint-rom/prepareValidateJointRom";
import { tellFreeJoints } from "../joint-rom/tellFreeJoints";
import { DEFAULT_JOINT_AXES } from "../kinematics/joint-axes/DEFAULT_JOINT_AXES";
import { swingTwistRangeFromAxes } from "../kinematics/swing-twist/swingTwistRangeFromAxes";
import { validateTransformScalars } from "../model-validation/validateTransformScalars";
import type { IPreparedPoseInput } from "./IPreparedPoseInput";
import type { IValidatePreparedPose } from "./IValidatePreparedPose";
import { prepareValidateHelperPoses } from "./prepareValidateHelperPoses";

/** Prepare a rig's per-bone rotation validators for repeated pose reads. */
export function prepareValidatePose(
  skeleton: IAutoMovieValidatePose.IInput["skeleton"],
): IValidatePreparedPose {
  type Validate = ReturnType<typeof prepareValidateJointRom>;
  const byBone = new Map<AutoMovieHumanoidBone, Validate | null>();
  const bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(
    skeleton.bones.map((bone) => [bone.bone, bone]),
  );
  for (const bone of skeleton.bones) {
    try {
      byBone.set(
        bone.bone,
        bone.constraint === null
          ? null
          : prepareValidateJointRom(
              bone.bone,
              bone.constraint,
              swingTwistRangeFromAxes(
                bone.bone,
                bone.axes ?? DEFAULT_JOINT_AXES,
              ),
            ),
      );
    } catch (error) {
      byBone.set(bone.bone, () => {
        throw error;
      });
    }
  }
  const validateHelpers = prepareValidateHelperPoses(skeleton);
  const shared = prepareJointSumLimits(skeleton);
  function read<Sink extends IAutoMovieViolationAppendRotationSink>(
    props: IPreparedPoseInput & { collector: Sink },
  ): Sink;
  function read(
    props: IPreparedPoseInput & { collector?: AutoMovieGeometryViolationCollector },
  ): AutoMovieGeometryViolationCollector;
  function read(
    props: IPreparedPoseInput & { collector?: IAutoMovieViolationAppendRotationSink },
  ): IAutoMovieViolationAppendRotationSink;
  function read(
    props: IPreparedPoseInput & { collector?: IAutoMovieViolationAppendRotationSink },
  ): IAutoMovieViolationAppendRotationSink {
    const path: string = props.path ?? "$input";
    const collector: IAutoMovieViolationAppendRotationSink =
      props.collector ?? new AutoMovieGeometryViolationCollector();
    const seen = new Set<AutoMovieHumanoidBone>();

    if (props.pose.skeleton !== skeleton.id)
      collector.push(
        "type",
        `${path}.skeleton`,
        `pose skeleton "${props.pose.skeleton}" does not match target skeleton "${skeleton.id}"`,
        props.pose.skeleton,
      );
    if (props.pose.root !== null)
      validateTransformScalars({
        transform: props.pose.root,
        path: `${path}.root`,
        label: "root transform",
        collector,
      });

    props.pose.joints.forEach((joint: IAutoMovieJointPose, i: number): void => {
      const jointPath: string = `${path}.joints[${i}]`;
      const validate = byBone.get(joint.bone);
      if (validate === undefined) {
        collector.push(
          "type",
          `${jointPath}.bone`,
          `bone "${joint.bone}" is not present in the target skeleton`,
          joint.bone,
        );
        return;
      }
      if (seen.has(joint.bone))
        collector.push(
          "type",
          `${jointPath}.bone`,
          `bone "${joint.bone}" is articulated more than once in this pose`,
          joint.bone,
        );
      seen.add(joint.bone);
      validate?.(joint, jointPath, collector);
    });
    tellFreeJoints(
      [...seen].map((name): IAutoMovieBone => bones.get(name)!),
      `${path}.joints`,
      collector,
    );
    shared.scan(
      props.pose.joints,
      ({ limit, actual, bound, excess }: IJointSumFault): void =>
        collector.push(
          "rom",
          `${path}.joints`,
          `the joints of shared limit ${limit} must together stay within ${bound}°, but reach ${actual.toFixed(1)}° (${excess.toFixed(1)}° past it)`,
          actual,
          excess,
        ),
    );
    if (props.pose.helpers !== undefined)
      validateHelpers(props.pose.helpers, `${path}.helpers`, collector);

    return collector;
  }
  return read;
}

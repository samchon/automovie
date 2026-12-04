import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieValidatePose,
  IAutoMovieViolationAppendRotationSink,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineValidation } from "../AutoMovieEngineValidation";
import { AutoMovieEngineViolationCollector } from "../AutoMovieEngineViolationCollector";

/*
 * Admit skeleton identity, optional root transform, duplicate/undeclared joint
 * bones and effective rig/default ROM.
 */
export function validatePose<
  Sink extends IAutoMovieViolationAppendRotationSink,
>(props: IAutoMovieValidatePose.IInjectedProps<Sink>): Sink;
export function validatePose(
  props: IAutoMovieValidatePose.IInput & {
    collector?: AutoMovieEngineViolationCollector;
  },
): AutoMovieEngineViolationCollector;
export function validatePose(
  props: IAutoMovieValidatePose.IInput & {
    collector?: IAutoMovieViolationAppendRotationSink;
  },
): IAutoMovieViolationAppendRotationSink {
  return validatePose.prepareValidatePose(props.skeleton)(props);
}

export namespace validatePose {
  export function prepareValidatePose(
    skeleton: IAutoMovieValidatePose.IInput["skeleton"],
  ): IValidatePreparedPose {
    type Validate = ReturnType<typeof AutoMovieEngineKinematics.prepareValidateJointRom>;
    const byBone = new Map<AutoMovieHumanoidBone, Validate | null>();
    for (const bone of skeleton.bones) {
      try {
        const constraint = AutoMovieEngineKinematics.getConstraint(
          bone.bone,
          bone.constraint,
        );
        byBone.set(
          bone.bone,
          constraint === null
            ? null
            : AutoMovieEngineKinematics.prepareValidateJointRom(
                bone.bone,
                constraint,
              ),
        );
      } catch (error) {
        byBone.set(bone.bone, () => {
          throw error;
        });
      }
    }
    function read<Sink extends IAutoMovieViolationAppendRotationSink>(
      props: IPreparedPoseInput & { collector: Sink },
    ): Sink;
    function read(
      props: IPreparedPoseInput & { collector?: AutoMovieEngineViolationCollector },
    ): AutoMovieEngineViolationCollector;
    function read(
      props: IPreparedPoseInput & { collector?: IAutoMovieViolationAppendRotationSink },
    ): IAutoMovieViolationAppendRotationSink;
    function read(
      props: IPreparedPoseInput & { collector?: IAutoMovieViolationAppendRotationSink },
    ): IAutoMovieViolationAppendRotationSink {
      const path: string = props.path ?? "$input";
      const collector: IAutoMovieViolationAppendRotationSink =
        props.collector ?? new AutoMovieEngineViolationCollector();
      const seen = new Set<AutoMovieHumanoidBone>();

      if (props.pose.skeleton !== skeleton.id)
        collector.push(
          "type",
          `${path}.skeleton`,
          `pose skeleton "${props.pose.skeleton}" does not match target skeleton "${skeleton.id}"`,
          props.pose.skeleton,
        );
      if (props.pose.root !== null)
        AutoMovieEngineValidation.validateTransformScalars({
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

      return collector;
    }
    return read;
  }
}

type IPreparedPoseInput = Omit<IAutoMovieValidatePose.IInput, "skeleton">;

interface IValidatePreparedPose {
  <Sink extends IAutoMovieViolationAppendRotationSink>(
    props: IPreparedPoseInput & { collector: Sink },
  ): Sink;
  (
    props: IPreparedPoseInput & { collector?: AutoMovieEngineViolationCollector },
  ): AutoMovieEngineViolationCollector;
  (
    props: IPreparedPoseInput & { collector?: IAutoMovieViolationAppendRotationSink },
  ): IAutoMovieViolationAppendRotationSink;
}

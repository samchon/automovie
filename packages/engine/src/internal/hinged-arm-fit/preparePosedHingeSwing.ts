import type {
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import type { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/**
 * A reader of the source hinge's swing as a model-space metre displacement. The end is
 * resolved at the source flexion and one degree more through the actual
 * clinical convention; their difference gives the authored bend-plane side
 * without assuming the hinge's sign. The mid joint lies opposite that swing
 * across the root-to-end line, so the no-hint fit uses root minus this vector.
 * Source joints use the existing first-record lookup and clinical zero when
 * absent. Source pose and prepared frames determine the result independently of
 * the target, so an unchanged workspace may share this reading.
 * Parameter props: The chain and its clinical mappings.
 * Parameter prepared: The chain's preparation.
 * Parameter axes: The mid bone's axes; its flexion is the hinge.
 * Returns: A reader of the end's displacement, model metres, by the source pose,
 * whose absent root and mid records use clinical zero.
 */
export function preparePosedHingeSwing(
  props: Pick<
    IAutoMovieFitChainToTargetProps,
    "chain" | "jointAxes" | "restFrames"
  >,
  prepared: IAutoMoviePreparedChainPlant,
  axes: IAutoMovieJointAxes,
): (pose: IAutoMoviePose) => IAutoMovieVector3 {
  const { chain } = props;
  const composeUpper: AutoMovieEngineKinematicsJointRotation.IComposer =
    AutoMovieEngineKinematics.prepareJointToQuaternion(
      props.jointAxes?.[chain.upper],
      props.restFrames?.[chain.upper],
    );
  const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
    AutoMovieEngineKinematics.prepareJointToQuaternion(
      axes,
      props.restFrames?.[chain.lower],
    );
  return (pose: IAutoMoviePose): IAutoMovieVector3 => {
    const upperJoint: IAutoMovieJointPose = posed(pose, chain.upper);
    const lowerJoint: IAutoMovieJointPose = posed(pose, chain.lower);
    const above: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      prepared.upper.worldRotation,
      composeUpper(upperJoint),
    );
    const mid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      prepared.upper.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(above, prepared.lowerOffset),
    );
    const prefix: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      above,
      prepared.lowerRotation,
    );
    const end = (flexion: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        mid,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(
            prefix,
            composeLower({ ...lowerJoint, flexion }),
          ),
          prepared.effectorOffset,
        ),
      );
    const flexion: number = lowerJoint.flexion ?? 0;
    return AutoMovieEngineVector3.subtract(end(flexion + 1), end(flexion));
  };
}

/**
 * A pose's first record of a bone, or clinical zero where it has none.
 */
function posed(
  pose: IAutoMoviePose,
  bone: AutoMovieHumanoidBone,
): IAutoMovieJointPose {
  return (
    pose.joints.find(
      (joint: IAutoMovieJointPose): boolean => joint.bone === bone,
    ) ?? { bone, flexion: 0, abduction: 0, twist: 0 }
  );
}

import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { AutoMovieGeometryPoseResolutionOperations } from "../../operations/AutoMovieGeometryPoseResolutionOperations";
import { firstJointRecord } from "./firstJointRecord";

const prepareJointToQuaternion = AutoMovieGeometryPoseResolutionOperations.prepareJointToQuaternion;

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
  const composeUpper: AutoMovieGeometryKinematicsJointRotation.IComposer =
    prepareJointToQuaternion(
      props.jointAxes?.[chain.upper],
      props.restFrames?.[chain.upper],
    );
  const composeLower: AutoMovieGeometryKinematicsJointRotation.IComposer =
    prepareJointToQuaternion(axes, props.restFrames?.[chain.lower]);
  return (pose: IAutoMoviePose): IAutoMovieVector3 => {
    const upperJoint: IAutoMovieJointPose = firstJointRecord(pose, chain.upper);
    const lowerJoint: IAutoMovieJointPose = firstJointRecord(pose, chain.lower);
    const above: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      prepared.upper.worldRotation,
      composeUpper(upperJoint),
    );
    const mid: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      prepared.upper.worldPosition,
      AutoMovieGeometryQuaternion.rotateVector(above, prepared.lowerOffset),
    );
    const prefix: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
      above,
      prepared.lowerRotation,
    );
    const end = (flexion: number): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.add(
        mid,
        AutoMovieGeometryQuaternion.rotateVector(
          AutoMovieGeometryQuaternion.multiply(
            prefix,
            composeLower({ ...lowerJoint, flexion }),
          ),
          prepared.effectorOffset,
        ),
      );
    const flexion: number = lowerJoint.flexion ?? 0;
    return AutoMovieGeometryVector3.subtract(end(flexion + 1), end(flexion));
  };
}

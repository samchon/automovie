import type {
  AutoMovieClinicalAxis,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  jointToQuaternionKinematics,
} from "../../kinematics/internal/jointToQuaternionKinematics";
import {
  jointToQuaternionOnBasisKinematicsJointRotation,
} from "../../kinematics/internal/jointToQuaternionOnBasisKinematicsJointRotation";
import {
  normalizeJointAxesKinematics,
} from "../../kinematics/internal/normalizeJointAxesKinematics";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * Read the source hinge's swing as a model-space metre displacement. The end is
 * resolved at the source flexion and one degree more through the actual
 * clinical convention; their difference gives the authored bend-plane side
 * without assuming the hinge's sign. The mid joint lies opposite that swing
 * across the root-to-end line, so the no-hint fit uses root minus this vector.
 * Source joints use the existing first-record lookup and clinical zero when
 * absent. Source pose and prepared frames determine the result independently of
 * the target, so an unchanged workspace may share this reading.
 * Parameter props: Source pose, chain and clinical mappings; absent root/mid
 * records use clinical zero.
 * Parameter prepared: The chain's preparation.
 * Parameter axes: The mid bone's axes; its flexion is the hinge.
 * Returns: The end's displacement, model metres.
 */
export function posedHingeSwing(
  props: Pick<
    IAutoMovieFitChainToTargetProps,
    "pose" | "chain" | "jointAxes" | "restFrames"
  >,
  prepared: IAutoMoviePreparedChainPlant,
  axes: IAutoMovieJointAxes,
): IAutoMovieVector3 {
  function posed(bone: IAutoMovieJointPose["bone"]): IAutoMovieJointPose {
    return (
      props.pose.joints.find(
        (j: IAutoMovieJointPose): boolean => j.bone === bone,
      ) ?? {
        bone,
        flexion: 0,
        abduction: 0,
        twist: 0,
      }
    );
  }
  const upperJoint: IAutoMovieJointPose = posed(props.chain.upper);
  const lowerJoint: IAutoMovieJointPose = posed(props.chain.lower);
  const above: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    prepared.upper.worldRotation,
    jointToQuaternionKinematics(
      upperJoint,
      props.jointAxes?.[props.chain.upper],
      props.restFrames?.[props.chain.upper],
    ),
  );
  const mid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    prepared.upper.worldPosition,
    AutoMovieEngineQuaternion.rotateVector(above, prepared.lowerOffset),
  );
  let prefix: IAutoMovieQuaternion | undefined;
  let composeLower:
    | (( joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>, ) => IAutoMovieQuaternion)
    | undefined;

  /*
   * Admit the lower basis at its first original end reading, not before it.
   */
  function lowerRotation(flexion: number): IAutoMovieQuaternion {
    const joint: IAutoMovieJointPose = { ...lowerJoint, flexion };
    composeLower ??= jointToQuaternionOnBasisKinematicsJointRotation.prepare(
      normalizeJointAxesKinematics(axes, "jointToQuaternion axes"),
      props.restFrames?.[props.chain.lower],
    );
    return composeLower(joint);
  }
  function end(flexion: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      mid,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(
          (prefix ??= AutoMovieEngineQuaternion.multiply(
            above,
            prepared.lowerRotation,
          )),
          lowerRotation(flexion),
        ),
        prepared.effectorOffset,
      ),
    );
  }
  const flexion: number = lowerJoint.flexion ?? 0;
  return AutoMovieEngineVector3.subtract(end(flexion + 1), end(flexion));
}

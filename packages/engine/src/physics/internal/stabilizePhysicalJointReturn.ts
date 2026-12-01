import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import {
  AutoMovieEnginePhysicalRotationVector,
} from "../AutoMovieEnginePhysicalRotationVector";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";

/*
 * Prepare the post-stabilization of a returning segment's parent-relative state
 * onto its joint's limits (Cline and Pai 2003, "Post-stabilization for rigid body simulation
 * with contact and constraints", ICRA): finite solver iterations leave a joint
 * a small drift past its limit box, and the return starts from the state
 * projected back onto it, each limited coordinate to its nearest bound in
 * closed form (`projectPhysicalJointRotation`). The origin and the velocities
 * are kept.
 * Parameter joint: The segment's joint; none for the root.
 * Returns: The reader of the solved parent-relative state: the projected state
 * and the radians the joint rotation moved.
 */
export function prepareStabilizePhysicalJointReturn(
  joint: IAutoMoviePhysicalJoint | undefined,
): (
  drifted: IAutoMovieSamplePhysicalTarget.IResult,
) => prepareStabilizePhysicalJointReturn.IResult {
  if (joint === undefined)
    return (
      drifted: IAutoMovieSamplePhysicalTarget.IResult,
    ): prepareStabilizePhysicalJointReturn.IResult => ({
      result: drifted,
      angle: 0,
    });
  const parentRotation: IAutoMovieRigidTransform["rotation"] =
    joint.parentFrame.rotation;
  const childRotation: IAutoMovieRigidTransform["rotation"] =
    joint.childFrame.rotation;
  const parentInverse: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.inverse(parentRotation);
  const childInverse: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.inverse(childRotation);
  return (
    drifted: IAutoMovieSamplePhysicalTarget.IResult,
  ): prepareStabilizePhysicalJointReturn.IResult => {
    const rotation: IAutoMovieRigidTransform["rotation"] =
      AutoMovieEngineQuaternion.multiply(
        parentInverse,
        AutoMovieEngineQuaternion.multiply(
          drifted.pose.rotation,
          childRotation,
        ),
      );
    const admitted: IAutoMovieRigidTransform["rotation"] =
      AutoMovieEnginePhysics.projectPhysicalJointRotation(joint, rotation);
    return {
      result: {
        ...drifted,
        pose: {
          position: drifted.pose.position,
          rotation: AutoMovieEngineQuaternion.multiply(
            parentRotation,
            AutoMovieEngineQuaternion.multiply(admitted, childInverse),
          ),
        },
      },
      angle: AutoMovieEngineVector3.length(
        AutoMovieEnginePhysicalRotationVector.log(
          AutoMovieEngineQuaternion.multiply(
            admitted,
            AutoMovieEngineQuaternion.inverse(rotation),
          ),
        ),
      ),
    };
  };
}

/*
 * Companion types of prepareStabilizePhysicalJointReturn.
 */
export namespace prepareStabilizePhysicalJointReturn {
  /*
   * A parent-relative state projected onto its joint's limits, and the
   * projection's angle.
   */
  export interface IResult {
    /*
     * The projected state; the drifted one unchanged for a segment without a
     * joint.
     */
    result: IAutoMovieSamplePhysicalTarget.IResult;

    /*
     * Radians the joint rotation moved; zero within the limits or without a
     * joint.
     */
    angle: number;
  }
}

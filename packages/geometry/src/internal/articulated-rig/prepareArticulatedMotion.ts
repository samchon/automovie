import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import type { ArticulatedRotation } from "./ArticulatedRotation";
import type { IArticulatedJoint } from "./IArticulatedJoint";
import type { IArticulatedMotion } from "./IArticulatedMotion";
import type { IArticulatedMove } from "./IArticulatedMove";
import type { IPreparedArticulation } from "./IPreparedArticulation";
import { STILL_JOINT } from "./STILL_JOINT";
import type { TellPose } from "./TellPose";
import { prepareAdmitArticulatedRotation } from "./prepareAdmitArticulatedRotation";
const prepareJointToQuaternionOnBasis = AutoMovieGeometryKinematicsJointRotation.prepareJointToQuaternionOnBasis;
const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;
const scale = AutoMovieGeometryVector3.scale;

/**
 * Prepare a link's joint motion from its inputs, after checking a spherical
 * joint's limit and locks.
 */
export function prepareArticulatedMotion<Bone extends string>(
  node: IPreparedArticulation<Bone>,
): IArticulatedMove {
  const joint: IArticulatedJoint = node.joint;
  if (joint.type === "fixed") return (): IArticulatedMotion => STILL_JOINT;
  if (joint.type === "spherical") {
    const compose: IJointComposer =
      prepareJointToQuaternionOnBasis(joint.axes);
    const admit: (
      angles: ArticulatedRotation,
      turn: IAutoMovieQuaternion,
      tell?: TellPose,
    ) => void = prepareAdmitArticulatedRotation(
      node.bone,
      joint.limit,
      joint.axes,
    );
    return (
      rotation: ArticulatedRotation | undefined,
      _travel: number | undefined,
      tell?: TellPose,
    ): IArticulatedMotion => {
      const angles: ArticulatedRotation =
        rotation === undefined
          ? { flexion: null, abduction: null, twist: null }
          : {
              flexion: rotation.flexion,
              abduction: rotation.abduction,
              twist: rotation.twist,
            };
      for (const axis of joint.locked)
        if ((angles[axis] ?? 0) !== 0) {
          const reason: string = `Articulated ${node.bone}.${axis} is locked`;
          if (tell === undefined) throw new RangeError(reason);
          tell(["links", node.bone], reason, angles[axis] ?? 0);
        }
      const turn: IAutoMovieQuaternion = compose(angles);
      admit(angles, turn, tell);
      return { translation: STILL_JOINT.translation, rotation: turn };
    };
  }
  if (joint.type === "prismatic")
    return (
      _rotation: ArticulatedRotation | undefined,
      travel: number | undefined,
    ): IArticulatedMotion => ({
      translation: scale(joint.axis, travel ?? 0),
      rotation: STILL_JOINT.rotation,
    });
  const turned: (angleDeg: number) => IAutoMovieQuaternion =
    prepareAxisAngle(joint.axis);
  return (
    _rotation: ArticulatedRotation | undefined,
    travel: number | undefined,
  ): IArticulatedMotion => ({
    translation: STILL_JOINT.translation,
    rotation: turned(travel ?? 0),
  });
}

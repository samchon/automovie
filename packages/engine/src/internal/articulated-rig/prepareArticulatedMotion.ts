import type { IAutoMovieQuaternion } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import type { ArticulatedRotation } from "./ArticulatedRotation";
import type { IArticulatedJoint } from "./IArticulatedJoint";
import type { IArticulatedMotion } from "./IArticulatedMotion";
import type { IArticulatedMove } from "./IArticulatedMove";
import type { IPreparedArticulation } from "./IPreparedArticulation";
import { prepareAdmitArticulatedRotation } from "./prepareAdmitArticulatedRotation";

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
    const compose: AutoMovieEngineKinematicsJointRotation.IComposer =
      AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
        joint.axes,
      );
    const admit: (
      angles: ArticulatedRotation,
      turn: IAutoMovieQuaternion,
    ) => void = prepareAdmitArticulatedRotation(
      node.bone,
      joint.limit,
      joint.axes,
    );
    return (rotation: ArticulatedRotation | undefined): IArticulatedMotion => {
      const angles: ArticulatedRotation =
        rotation === undefined
          ? { flexion: null, abduction: null, twist: null }
          : {
              flexion: rotation.flexion,
              abduction: rotation.abduction,
              twist: rotation.twist,
            };
      for (const axis of joint.locked)
        if ((angles[axis] ?? 0) !== 0)
          throw new RangeError(`Articulated ${node.bone}.${axis} is locked`);
      const turn: IAutoMovieQuaternion = compose(angles);
      admit(angles, turn);
      return { translation: STILL_JOINT.translation, rotation: turn };
    };
  }
  if (joint.type === "prismatic")
    return (
      _rotation: ArticulatedRotation | undefined,
      travel: number | undefined,
    ): IArticulatedMotion => ({
      translation: AutoMovieEngineVector3.scale(joint.axis, travel ?? 0),
      rotation: STILL_JOINT.rotation,
    });
  const turned: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(joint.axis);
  return (
    _rotation: ArticulatedRotation | undefined,
    travel: number | undefined,
  ): IArticulatedMotion => ({
    translation: STILL_JOINT.translation,
    rotation: turned(travel ?? 0),
  });
}

/** A joint that adds no motion. */
const STILL_JOINT: IArticulatedMotion = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

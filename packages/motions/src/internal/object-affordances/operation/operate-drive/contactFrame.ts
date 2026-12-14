import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieAffordance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A contact's full world transform, including the frame's tangent turn. */
export function contactFrame(
  frame: IAutoMovieRigidTransform,
  affordance: IAutoMovieAffordance,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieCoreVector3.add(
      frame.position,
      AutoMovieCoreQuaternion.rotateVector(
        frame.rotation,
        affordance.frame.translation,
      ),
    ),
    rotation: AutoMovieCoreQuaternion.multiply(
      frame.rotation,
      affordance.frame.rotation,
    ),
  };
}

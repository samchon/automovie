import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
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
    position: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        affordance.frame.translation,
      ),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      affordance.frame.rotation,
    ),
  };
}

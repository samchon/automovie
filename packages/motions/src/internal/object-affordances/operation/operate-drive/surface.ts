import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The reduced surface read used by the operate laws. */
export function surface(
  frame: IAutoMovieRigidTransform,
  normal: IAutoMovieVector3 = { x: 0, y: 1, z: 0 },
): IAutoMovieMotionHumanOperateDrive.IPlace {
  return {
    point: frame.position,
    normal: AutoMovieCoreQuaternion.rotateVector(frame.rotation, normal),
  };
}

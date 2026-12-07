import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanOperateDrive,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** The reduced surface read used by the operate laws. */
export function surface(
  frame: IAutoMovieRigidTransform,
): IAutoMovieMotionHumanOperateDrive.IPlace {
  return {
    point: frame.position,
    normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
      x: 0,
      y: 1,
      z: 0,
    }),
  };
}

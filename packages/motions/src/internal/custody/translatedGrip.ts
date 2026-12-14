import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Move a held frame by the wrist's translation without changing its attitude. */
export function translatedGrip(
  frame: IAutoMovieRigidTransform,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  return {
    rotation: frame.rotation,
    position: AutoMovieCoreVector3.add(
      frame.position,
      AutoMovieCoreVector3.subtract(to, from),
    ),
  };
}

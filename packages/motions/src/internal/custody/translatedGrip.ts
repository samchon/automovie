import { AutoMovieEngineVector3 } from "@automovie/engine";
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
    position: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineVector3.subtract(to, from),
    ),
  };
}

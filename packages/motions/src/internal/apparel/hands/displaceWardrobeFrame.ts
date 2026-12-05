import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A local translation without a change to the unit quaternion.
 */
export function displaceWardrobeFrame(
  from: IAutoMovieRigidTransform,
  delta: IAutoMovieVector3,
): IAutoMovieRigidTransform {
  return {
    ...from,
    position: AutoMovieEngineVector3.add(from.position, delta),
  };
}

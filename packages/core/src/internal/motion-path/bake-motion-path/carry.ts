import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../../math/algebra/AutoMovieCoreQuaternion";
import { shortestArcBetween } from "../../rotation/shortestArcBetween";

/**
 * The frame turned by the least rotation between two tangents.
 */
export function carry(
  frame: IAutoMovieQuaternion,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  return AutoMovieCoreQuaternion.normalize(
    AutoMovieCoreQuaternion.multiply(shortestArcBetween(from, to), frame),
  );
}

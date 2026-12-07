import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { shortestArcBetween } from "../../rotation/shortestArcBetween";

/**
 * The frame turned by the least rotation between two tangents.
 */
export function carry(
  frame: IAutoMovieQuaternion,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  return AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(shortestArcBetween(from, to), frame),
  );
}

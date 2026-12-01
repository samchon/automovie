import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * A vector divided by its length.
 */
export function scaleHumanReachVariation(v: IAutoMovieVector3, length: number): IAutoMovieVector3 {
  return AutoMovieEngineVector3.scale(v, 1 / length);
}

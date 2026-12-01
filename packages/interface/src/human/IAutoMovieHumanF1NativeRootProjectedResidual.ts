import type { AutoMovieVector3Tuple } from "../geometry/AutoMovieVector3Tuple";

/** A signed residual projected on a regular source normal and tangent plane. */
export interface IAutoMovieHumanF1NativeRootProjectedResidual {
  normal: number;
  tangent: AutoMovieVector3Tuple;
}

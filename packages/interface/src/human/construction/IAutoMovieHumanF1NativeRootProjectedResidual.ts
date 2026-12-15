import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";

/** A signed residual projected on a regular source normal and tangent plane. */
export interface IAutoMovieHumanF1NativeRootProjectedResidual {
  /** Signed residual along the source's outward unit normal, mm. */
  normal: number;

  /** Residual component in the source's tangent plane, mm. */
  tangent: AutoMovieVector3Tuple;
}

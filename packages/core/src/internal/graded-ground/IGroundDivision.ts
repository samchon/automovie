import type { IAutoMovieHeightRule } from "@automovie/interface";

/** A convex polygon divided by another one. */
export interface IGroundDivision {
  /** What lies in the other one; `null` when they share no area. */
  readonly inside: readonly IAutoMovieHeightRule.IBedCorner[] | null;

  /** Convex polygons that make up the rest. */
  readonly outside: readonly (readonly IAutoMovieHeightRule.IBedCorner[])[];
}

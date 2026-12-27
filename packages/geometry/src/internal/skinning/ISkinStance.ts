import type { IAutoMovieResolvedBone } from "@automovie/interface";

/** One pose of a skin with where its vertices lie in it. */
export interface ISkinStance {
  /** The links at rest. */
  readonly rest: readonly IAutoMovieResolvedBone[];

  /** The links in the pose. */
  readonly bones: readonly IAutoMovieResolvedBone[];

  /** Where the vertices of the skin lie in the pose, `XYZ` triples in metres. */
  readonly positions: ArrayLike<number>;
}

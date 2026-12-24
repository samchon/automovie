import type { IAutoMovieResolvedBone } from "@automovie/interface";

/** One pose of a skin. */
export interface ISkinRequest {
  /** The links where the pose places them. */
  readonly bones: readonly IAutoMovieResolvedBone[];

  /** The weight of each target that the joints drive. The strain fits the shape of these alone. */
  readonly driven: readonly (number | undefined)[];

  /** The weights of all targets. */
  readonly resolved: readonly number[];
}

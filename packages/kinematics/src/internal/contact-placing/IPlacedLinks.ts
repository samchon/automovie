import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Some links of one body at one second. */
export interface IPlacedLinks {
  /** The value of each coordinate from the root to the asked links, in its own unit. The others are not read. */
  readonly values: Float64Array;

  /** The asked links in the world, in the order of the request. */
  readonly links: readonly IAutoMovieRigidTransform[];
}

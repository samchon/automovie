import type { IAutoMovieTransform } from "@automovie/interface";

/** Terminal stations in wood-local metres, before an instance or connection places the wood. */
export interface IGrowthTwigs {
  readonly branches: readonly (readonly IAutoMovieTransform[])[];
  readonly scale: number;
}

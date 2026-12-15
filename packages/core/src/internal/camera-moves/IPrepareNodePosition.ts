import type {
  IAutoMovieSampledChannel,
  IAutoMovieVector3,
} from "@automovie/interface";

export type IPrepareNodePosition = (
  t: number,
  sampled: readonly (IAutoMovieSampledChannel | undefined)[],
) => IAutoMovieVector3 | null;

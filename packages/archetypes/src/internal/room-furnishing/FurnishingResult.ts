import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieResult,
} from "@automovie/interface";

/** What a kit states: what stands in its room, or why it cannot. */
export type FurnishingResult = IAutoMovieResult<
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieArchetypeError,
  null
>;

import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

/** The posed model a line end is found on: the leader's or the trailer's. */
export interface ITowedRideModel {
  /** The model's archetype name, which a refusal names. */
  archetype: string;

  /** The model's parts in its current pose. */
  parts: readonly IAutoMovieModelPart[];

  /** The model's contacts in its current pose. */
  affordances: readonly IAutoMovieAffordance[];
}

import type { IAutoMovieResolvedBone } from "@automovie/interface";

/**
 * Contact classification observes position only; full FK frames remain valid
 * inputs.
 */
export type IContactPoint =
  | IAutoMovieResolvedBone
  | Pick<IAutoMovieResolvedBone, "worldPosition">;

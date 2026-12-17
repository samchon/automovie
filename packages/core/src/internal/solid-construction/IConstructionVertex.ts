import type {
  IAutoMovieConstructionRealization,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

/** A final raw row with boundary and mesh incidence kept separate. */
export interface IConstructionVertex extends IAutoMovieConstructionRealization.IVertex {
  /** Borrowed surface of the original evaluating owner. */
  readonly authority: IAutoMovieSolidSurface;
  /** Shared point of the final body, or null away from a published cycle. */
  readonly boundary: number | null;
  /** Ordered offsets into final indices. Empty for an unreferenced row. */
  readonly corners: number[];
}

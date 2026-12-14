import type { AutoMovieCorePlanarSupport } from "@automovie/core";

/** Nominal terminal position and distal headings for one transfer sample. */
export interface IQuadrupedRestSupportPreference {
  readonly position: number;
  readonly directions: AutoMovieCorePlanarSupport.IPreferredDistal;
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/** One oval cross-section of a skin tube at rest. */
export interface IQuadrupedSkinStation {
  /** The section's centre on the tube's axis, model metres. */
  centre: IAutoMovieVector3;

  /**
   * The semi-axis across the body, metres: along the model's lateral `X`
   * axis as the section sees it.
   */
  across: number;

  /** The other semi-axis, metres, square to the tube's axis and to `across`. */
  along: number;

  /**
   * The joints the section's vertices follow: each a place in the skin's
   * joints and its weight. At most four, the weights summing to one.
   */
  influences: readonly (readonly [joint: number, weight: number])[];
}

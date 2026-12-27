import type { IAutoMovieLightBase } from "./IAutoMovieLightBase";
import type { IAutoMovieLightPattern } from "./IAutoMovieLightPattern";

/**
 * Omnidirectional finite-position light with physical distance falloff and
 * optional infinite influence range.
 */
export interface IAutoMoviePointLight
  extends IAutoMovieLightBase, IAutoMovieLightPattern {
  /** Discriminator. */
  type: "point";

  /** Range in meters beyond which the light contributes nothing. `0` = infinite. */
  range: number;
}

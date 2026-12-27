import type { IAutoMovieLightBase } from "./IAutoMovieLightBase";
import type { IAutoMovieLightPattern } from "./IAutoMovieLightPattern";

/**
 * Aimed punctual source with finite-position falloff and a declared emission
 * cone.
 */
export interface IAutoMovieSpotLight
  extends IAutoMovieLightBase, IAutoMovieLightPattern {
  /** Discriminator. */
  type: "spot";

  /** Range in meters beyond which the light contributes nothing. `0` = infinite. */
  range: number;

  /**
   * Half-angle of the cone in degrees, `(0, 90]`.
   *
   * @exclusiveMinimum 0
   * @maximum 90
   */
  coneAngle: number;

  /**
   * Half-angle in degrees within which the beam is full, `[0, coneAngle]`. From
   * there it fades to nothing at `coneAngle`. Omitted, or no smaller than
   * `coneAngle`, the edge is hard.
   *
   * @minimum 0
   * @maximum 90
   */
  innerConeAngle?: number;
}

import type { AutoMovieMorphTargetDriverFactor } from "./AutoMovieMorphTargetDriverFactor";

/**
 * Makes a morph target's weight follow the pose or other expressions, so a
 * shape that a bent joint or a mixture of expressions needs, such as a
 * corrective, appears wherever they are applied.
 *
 * The weight is the product of the factors, as a combination shape of
 * pose-space deformation takes, so the target acts only where every factor
 * does. It is unclamped: a product outside `[0, 1]` under- or over-drives the
 * target.
 */
export interface IAutoMovieMorphTargetDriver {
  /**
   * The values multiplied into the weight, in any order.
   *
   * @minItems 1
   */
  factors: AutoMovieMorphTargetDriverFactor[];
}

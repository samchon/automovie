import type { IAutoMovieDrivenCurve } from "../core/IAutoMovieDrivenCurve";
import type { IAutoMovieRigCoordinate } from "../rig/IAutoMovieRigCoordinate";

/**
 * Makes the weight of a morph target follow the values of a pose, so a shape that a bent joint or
 * a mixture of expressions needs appears wherever they are applied.
 *
 * The weight is the product of the factors, as a combination shape of pose-space deformation
 * takes, so the target acts only where every factor does. It is not clamped: a product outside
 * `[0, 1]` under- or over-drives the target.
 */
export interface IAutoMovieShapeWeight {
  /**
   * The values multiplied into the weight, in any order.
   *
   * @minItems 1
   */
  readonly factors: readonly IAutoMovieShapeWeight.IFactor[];
}
export namespace IAutoMovieShapeWeight {
  /** One value that is multiplied. */
  export interface IFactor {
    /**
     * An axis of a joint or of a reading, or a channel such as the weight of an expression. One
     * that the rig of the model does not have reads zero.
     */
    readonly coordinate: IAutoMovieRigCoordinate;

    /** Map from the value, in its own unit, to the factor. It holds its end outputs. */
    readonly curve: IAutoMovieDrivenCurve;
  }
}

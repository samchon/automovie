import type { IAutoMovieAngleRange } from "./IAutoMovieAngleRange";

/**
 * The swing-and-twist limit of a ball joint.
 *
 * @todo Waits for the engine's one joint family, whose numbered coordinates
 *   each have an axis, a range and a unit. Then that joint replaces this type,
 *   and a clinical word is the label of a coordinate.
 */
export interface IAutoMovieSwingTwistLimit {
  /**
   * The limb's turn about its own long axis from the rest pose by swing-twist
   * decomposition, in degrees; positive external, negative internal.
   */
  twist: IAutoMovieAngleRange;

  /**
   * The farthest the limb's long axis may point from its rest direction, in
   * degrees, below 180 so the antipode lies outside the range; defaults to the
   * flexion and abduction intervals' reach when absent.
   *
   * @exclusiveMaximum 180
   */
  reach?: number;
}

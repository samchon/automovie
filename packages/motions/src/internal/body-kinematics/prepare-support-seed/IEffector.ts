import type { ILimb } from "./ILimb";
import type { Target } from "./Target";

/**
 * An articulated contact that the body fit must bring to its target.
 */
export interface IEffector {
  /**
   * The side's arm or leg, if the contact rides its endpoint.
   */
  limb: ILimb | undefined;

  /**
   * The point for the static fit, in its declared goal frame.
   */
  target: Target;

  /**
   * The target bone's index.
   */
  index: number;

  /**
   * The world coordinates the target constrains.
   */
  x: boolean;
  y: boolean;
  z: boolean;

  /**
   * A floor-bearing foot supplies its own sole height when y is implicit.
   */
  floor: boolean;
}

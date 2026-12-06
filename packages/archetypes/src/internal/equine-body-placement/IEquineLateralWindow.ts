import type { EquineLateralTechnique } from "./EquineLateralTechnique";

/**
 * One admitted figure on the film clock.
 */
export interface IEquineLateralWindow {
  /**
   * The figure's name, for its instants.
   */
  kind: EquineLateralTechnique["kind"];
  /**
   * Film second the leg begins.
   */
  from: number;
  /**
   * Film second the leg ends.
   */
  to: number;
  /**
   * Seconds of each ramp.
   */
  blend: number;
  /**
   * Full heading offset of the body from the travel heading, degrees,
   * positive to the left.
   */
  yaw: number;
}

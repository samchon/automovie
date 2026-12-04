import type { Technique } from "./Technique";

/**
 * One admitted figure on the film clock.
 */
export interface IWindow {
  /*
   * The figure's name, for its instants.
   */
  kind: Technique["kind"];
  /*
   * Film second the leg begins.
   */
  from: number;
  /*
   * Film second the leg ends.
   */
  to: number;
  /*
   * Seconds of each ramp.
   */
  blend: number;
  /*
   * Full heading offset of the body from the travel heading, degrees,
   * positive to the left.
   */
  yaw: number;
}

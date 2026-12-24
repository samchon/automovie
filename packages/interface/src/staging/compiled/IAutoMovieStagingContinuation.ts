import type { IAutoMovieStagedMotion } from "./IAutoMovieStagedMotion";

/**
 * A compiled motion at whose state another staging begins.
 *
 * Nothing of the earlier staging goes on by itself, and none of its moments can be
 * named. A relation that shall last is stated again. Its directions that are kept
 * take the place that the bodies have at `second`. A body that one relation holds in
 * all directions keeps its place in its holder to the last bit. Any other kept place
 * is the earlier one up to the rounding of the read pose.
 */
export interface IAutoMovieStagingContinuation {
  /** The motion that went before. It is only read. */
  readonly motion: IAutoMovieStagedMotion;

  /**
   * The second of that motion which is second 0 of the new staging. The state is
   * the one just before it, so an impact at this very second has not happened. A
   * second outside the motion is read at its nearest end, with a finding.
   */
  readonly second: number;
}

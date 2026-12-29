import type { IAutoMovieRouteManner } from "../IAutoMovieRouteManner";

/**
 * Directed or bidirectional traversal link joining two declared anchors or ports
 * across spaces within an environment or part-space hierarchy.
 */
export interface IAutoMovieEnvironmentSpaceLink {
  /** Link identifier unique among sibling links. */
  readonly id: string;

  /** Starting anchor or port path. */
  readonly from: readonly [string, ...string[]];

  /** Ending anchor or port path. */
  readonly to: readonly [string, ...string[]];

  /** Support between the two endpoints. Omission means floor. */
  readonly support?: IAutoMovieRouteManner.Support;

  /** Optional reach or maximum step distance in metres. */
  readonly reach?: number;

  /** Optional control or mechanism path gating this link. */
  readonly control?: readonly [string, ...string[]];

  /** Allowed traversal direction; defaults to `"both"`. */
  readonly direction?: "both" | "forward" | "backward";

  /** Optional clear passage width in metres. */
  readonly width?: number;

  /** Optional clear passage height in metres. */
  readonly height?: number;

  /**
   * Nominal uninterrupted traversal time in finite, nonnegative seconds on
   * the motion clock. Applies to each allowed direction. Omission leaves the
   * route link without a default duration.
   *
   * @minimum 0
   */
  readonly duration?: number;
}

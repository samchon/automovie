/** One duration as this package solves it. */
export interface IMomentRow {
  /** Number of the duration. Below -1 it is a need of moments at a share. */
  readonly duration: number;

  /** Number of the moment from which it counts. */
  readonly from: number;

  /** Number of the moment to which it counts. */
  readonly to: number;

  /** Least seconds, or negative infinity. */
  readonly least: number;

  /** Greatest seconds, or infinity. */
  readonly most: number;

  /** Whether its bounds may give way within the tolerance. */
  readonly own: boolean;

  /**
   * When its wish is met: 1 for author preferences, 2 for yielded rig-limit or round-found bounds,
   * 3 for unyielded limit-only shortest durations, 4 for backward-counted moments. 0 when it has
   * none, and -1 for a declared bound that was left out, which is missed by as little as can be
   * before any author wish counts.
   */
  readonly layer: number;

  /** Seconds that are wanted as they were stated. */
  readonly wish: number;

  /** The wish cut to the bounds. */
  readonly target: number;

  /** Seconds by which it misses for each unit of giving. */
  readonly weight: number;
}

import type { IAutoMovieRoutePlan } from "@automovie/interface";

import type { IRoutePose } from "./IRoutePose";

/** The worst thing that a body misses at a pose or along a piece. */
export interface IRouteBreach {
  readonly limit: IAutoMovieRoutePlan.ILimit;
  /**
   * Metres beyond the limit, at most 0 where the limit holds, and Infinity where
   * no ground follows. A slope counts by its rise over one spacing, and a way
   * against the one way of a ground by what one spacing goes back.
   */
  readonly excess: number;
  /** In the unit of the limit, null for a gap without an end. */
  readonly measured: number | null;
  /** Signed clearance interval for enclosing hulls, in metres. */
  readonly clearance?: {
    readonly lower: number;
    readonly upper: number;
    readonly required: number;
  };
  readonly bound: number;
  readonly solid: string | null;
  readonly pose: IRoutePose;
}

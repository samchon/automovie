import type { AutoMovieStagingRank } from "@automovie/interface";

/**
 * What a movement misses, the strongest rank first.
 *
 * It holds whole numbers alone, so rounding decides nothing between two movements. A rank in
 * which nothing is missed has no entry, and a movement without a miss has none at all.
 */
export type IMovementScore = readonly IMovementScore.IRank[];
export namespace IMovementScore {
  /** What is missed in one rank. */
  export interface IRank {
    /**
     * The rank. Limits of a rig that no wish may pass stand at `-Infinity`, and those of speed
     * and acceleration at `Infinity`.
     */
    readonly rank: AutoMovieStagingRank;

    /**
     * One entry for each requirement and each cell of time in which it is missed, the greatest
     * first: how many tolerances are missing there, rounded up. Each is above 1.
     */
    readonly misses: readonly number[];
  }
}

import type { IAutoMovieStagingReportRound } from "@automovie/interface";

import type { IMovementScore } from "./IMovementScore";

/**
 * What one round of a step has made and found.
 *
 * @template Lists What later rounds are asked with. A round only adds to it.
 */
export interface IRound<Lists> {
  /** What its movement misses. */
  readonly score: IMovementScore;

  /** The lists with everything that this round has found. */
  readonly lists: Lists;

  /** Kinds that added something new to the lists. */
  readonly grown: readonly IRound.Kind[];

  /** Kinds that a further round could mend while this movement is the best one. */
  readonly open: readonly IRound.Kind[];
}
export namespace IRound {
  /** Why a movement is worked out again, by its name in a report. */
  export type Kind = Extract<IAutoMovieStagingReportRound["work"], "momentum" | "clearance" | "load">;

  /** A kind whose rounds were used up while something of it was still open. */
  export interface IEnded {
    readonly kind: Kind;

    /** Rounds that were done. */
    readonly rounds: number;
  }
}

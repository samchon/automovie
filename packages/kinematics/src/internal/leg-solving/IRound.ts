import type { IAutoMovieStagingReportRound } from "@automovie/interface";

import type { IMovementScore } from "./IMovementScore";

/** What one time of work on a step has made and found. */
export interface IRound {
  /** What its movement misses. */
  readonly score: IMovementScore;

  /** Kinds that a further round could mend. */
  readonly open: readonly IRound.Kind[];
}
export namespace IRound {
  /** Why a movement is worked out again, by its name in a report. */
  export type Kind = Extract<IAutoMovieStagingReportRound["work"], "momentum" | "clearance">;

  /** A kind of which something is still open when the work ends. */
  export interface IEnded {
    readonly kind: Kind;

    /** Repairs that were tried. */
    readonly rounds: number;
  }
}

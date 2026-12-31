import type { IAutoMovieStagingReportRound } from "@automovie/interface";

import type { IMovementScore } from "./IMovementScore";

/** What one time of work on a step has made and found. */
export interface IRound {
  /** What its movement misses. That of a repair which is no better may end where that is decided. */
  readonly score: IMovementScore;

  /** Kinds that a further round could mend. */
  readonly open: readonly IRound.IOpen[];

  /** Whether the next round begins in another way instead of repairing this one. Absent, it repairs it. */
  readonly isRenewed?: boolean;
}
export namespace IRound {
  /** Why a movement is worked out again, by its name in a report. */
  export type Kind = Extract<IAutoMovieStagingReportRound["work"], "momentum" | "clearance">;

  /** A kind that a further round could mend. */
  export interface IOpen {
    readonly kind: Kind;

    /** What the movement misses of this kind alone. */
    readonly misses: IMovementScore;
  }

  /** A kind of which something is still open when the work ends. */
  export interface IEnded {
    readonly kind: Kind;

    /** Repairs that were tried. */
    readonly rounds: number;

    /** Whether a repair stopped helping or the budget ran out. */
    readonly termination: NonNullable<IAutoMovieStagingReportRound["termination"]>;

    /** Which attempt supplied the remaining miss, including a rejected retry. */
    readonly attempts: IAttempts;
  }

  /** Attempts count from one, including the initial movement. */
  export interface IAttempts {
    readonly selected: number;
    readonly renewals: number;
    readonly reason: "limit" | "failed" | "tie" | "worse" | "no-progress";
    /** A retry that failed or whose score did not improve on the selection. */
    readonly rejected?: number;
  }
}

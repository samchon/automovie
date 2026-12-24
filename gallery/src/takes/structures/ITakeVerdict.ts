import type { IAutoMovieMotionInterval, IAutoMovieQuantity } from "@automovie/interface";

/** Whether a take shows what its staging states, and everything that speaks against it. */
export interface ITakeVerdict {
  /**
   * The strongest finding: `failed` before `unverified` before `passed`. A take is `passed`
   * only when everything was tested and met. Notes change nothing.
   */
  readonly outcome: "passed" | "failed" | "unverified";

  /** What was missed, was not tested or is worth a look, in the order of the report. */
  readonly findings: readonly ITakeVerdict.IFinding[];
}
export namespace ITakeVerdict {
  /** One thing that is not as stated. */
  export interface IFinding {
    /** What it does to the verdict. A `note` does nothing. */
    readonly level: "failed" | "unverified" | "note";

    /** The statement, the limit or the pair of bodies that it speaks of. */
    readonly subject: string;

    /** The seconds it speaks of. */
    readonly interval: IAutoMovieMotionInterval;

    /** The second at which it is worst, or `null` when there is none. */
    readonly worst: number | null;

    /** What is missing, or `null` where nothing was measured. */
    readonly remains: IAutoMovieQuantity | null;

    /** The statements and limits that stood against it, strongest first. */
    readonly against: readonly string[];

    /** What happened, in one sentence. */
    readonly reason: string;
  }
}

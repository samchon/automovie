import type { IAutoMovieRecoveryError } from "../errors/IAutoMovieRecoveryError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieRecoveryMapJointFit } from "./IAutoMovieRecoveryMapJointFit";

/** Callbacks that can decline further scene work. */
export namespace AutoMovieRecoveryBudgetCallback {
  /** Work admission result or a callback with no independent ledger. */
  export type IStatus = void | IAutoMovieResult<null, IAutoMovieRecoveryError.ISceneBudget>;

  /** Charge before starting the requested amount of work. */
  export type Charge = (amount: number) => IStatus;

  /** Poll before starting the next fitting or growth step. */
  export type Checkpoint = () => IStatus;

  /** Report progress at one phase of a scene transaction. */
  export type Progress = (phase: string, completed: number, total: number) => IStatus;

  /** Observe a detached proposal before or after numerical refinement. */
  export type Proposal = (
    points: number,
    observations: number,
    report: IAutoMovieRecoveryMapJointFit | null,
  ) => IStatus;
}

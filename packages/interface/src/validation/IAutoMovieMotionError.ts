import type { IAutoMovieMotionHumanRefusal } from "../motion/IAutoMovieMotionHumanRefusal";
import type { IAutoMovieError } from "./IAutoMovieError";

/** An unrealized human action or a plausibility finding about its motion. */
export interface IAutoMovieMotionError
  extends IAutoMovieError<"motion", IAutoMovieMotionHumanRefusal.Kind> {
  /** Name of the performer whose action was prepared. */
  readonly performer: string;

  /** Name of the affected action. */
  readonly act: string;

  /** One-based occurrence in the performer's chain, zero before placement. */
  readonly instance: number;

  /** Action parameter or composition axis that produced the finding. */
  readonly axis: string;

  /** Feasible inputs, or null when the law has no feasible range or list. */
  readonly feasible: IAutoMovieError.IFeasible | null;

  /** Arm group that the law identifies, when applicable. */
  readonly group?: number;
}

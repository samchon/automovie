import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieMotionHumanRefusal } from "./IAutoMovieMotionHumanRefusal";
import type { IAutoMovieErrorFeasible } from "./IAutoMovieErrorFeasible";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** An unrealized performer or entity action, or a finding about its motion. */
export interface IAutoMovieMotionError
  extends IAutoMovieErrorBase<"motion", IAutoMovieMotionHumanRefusal.Kind> {
  /** The performer or entity id. Empty for a law called without either. */
  readonly performer: string;

  /** Name of the affected action. */
  readonly act: string;

  /** One-based occurrence in the performer's chain. Zero for an unscheduled law. */
  readonly instance: number;

  /** Action parameter or composition axis that produced the finding. */
  readonly axis: string;

  /** Feasible inputs, or null when the law has no feasible range or list. */
  readonly feasible: IAutoMovieErrorFeasible | null;

  /** Arm group that the law identifies, when applicable. */
  readonly group?: number;
}

/** Result shapes used by motion measurements. */
export namespace IAutoMovieMotionError {
  /** A motion measurement, with its available fallback when admission fails. */
  export type IResult<T, FallbackT = null> = IAutoMovieResult<T, IAutoMovieMotionError, FallbackT>;
}

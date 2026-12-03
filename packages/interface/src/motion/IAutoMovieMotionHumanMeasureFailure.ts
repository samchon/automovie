import type { IAutoMovieMotionHumanRefusal } from "./IAutoMovieMotionHumanRefusal";

/**
 * Why a measure could not answer. The command the measure sizes refuses the
 * same inputs with the same facts.
 */
export interface IAutoMovieMotionHumanMeasureFailure {
  /** Not measured. */
  success: false;

  /** The class of refusal. */
  kind: IAutoMovieMotionHumanRefusal.Kind;

  /** The input at fault, by its property path. */
  axis: string;

  /** The value given on that axis, or as it was measured. */
  value: unknown;

  /** What the axis accepts; null when no value of it is feasible. */
  feasible: IAutoMovieMotionHumanRefusal.IFeasible | null;

  /** Why it is refused, with the measured numbers. */
  reason: string;

  /** One sentence naming what to change. */
  fix: string;
}

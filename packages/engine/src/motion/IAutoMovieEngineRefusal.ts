import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

/**
 * Inputs a motion kernel cannot prepare, with what the caller changes.
 *
 * @template Kind The refusal kinds the kernel names.
 */
export interface IAutoMovieEngineRefusal<Kind extends string = string> {
  /** Discriminator of a refusal. */
  success: false;

  /** The condition that failed. */
  type: Kind;

  /** The input at fault, such as `points[3]` or `limits.acceleration`. */
  axis: string;

  /** The value measured there, in the feasible range's unit. */
  value: number;

  /** The values the input may take; null when no range can be stated. */
  feasible: IAutoMovieMotionTrajectory.IRange | null;

  /** What the caller changes to be admitted. */
  fix: string;
}

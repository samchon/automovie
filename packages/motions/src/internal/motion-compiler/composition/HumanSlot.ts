import type { IAutoMovieMotionHumanAuthoring } from "@automovie/interface";

/**
 * What one place of the part order holds: its outcome, every outcome of an
 * `inputs` place, or none for a suppressed part.
 */
export type HumanSlot =
  | IAutoMovieMotionHumanAuthoring.IPartOutcome
  | readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[]
  | undefined;

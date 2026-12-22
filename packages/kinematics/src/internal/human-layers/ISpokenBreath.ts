import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IStep } from "./IStep";

/** A breath taken to speak: quickly in, and out over the phrases it carries. */
export interface ISpokenBreath extends IAutoMovieMotionInterval {
  /** The steps of the air in the lungs, in resting breaths. */
  readonly steps: readonly IStep[];
}

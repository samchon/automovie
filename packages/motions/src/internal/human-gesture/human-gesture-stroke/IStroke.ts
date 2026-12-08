import type {
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { IBound } from "./IBound";

/** The measured phase lengths and the stroke held for a selected clock. */
export interface IStroke {
  natural: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>;
  bind(
    phases: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant>,
  ): IBound;
}

import type { IAutoMovieMotionEvent } from "@automovie/interface";
import type { IAnswerForceSwing } from "./IAnswerForceSwing";

/** A judged answer. */
export interface IAnswerForceJudged {
  /** Each recovery swing, action seconds. */
  swings: IAnswerForceSwing[];

  /** Its instants, seconds after the push. */
  events: IAutoMovieMotionEvent[];

  /** Its length from the push until it settles, seconds. */
  seconds: number;
}

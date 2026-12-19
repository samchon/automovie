import type { IAutoMovieVector3 } from "@automovie/interface";

/** The push an answer meets. */
export interface IAnswerPush {
  /** The action second it lands. */
  time: number;

  /** Its impulse, newton-seconds in the world; a stated push speed when absent. */
  impulse?: IAutoMovieVector3;
}

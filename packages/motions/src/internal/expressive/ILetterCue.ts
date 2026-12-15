import type { AutoMovieMotionHumanExpressive } from "../../templates/expression/expressive/AutoMovieMotionHumanExpressive";

/** A letter's pose and span with its indexed clock name. */
export interface ILetterCue extends AutoMovieMotionHumanExpressive.ILetter {
  name: string;
}

import type { IAutoMovieMotionHumanHandToFaceDrawnHold } from "./IAutoMovieMotionHumanHandToFaceDrawnHold";
import type { IAutoMovieMotionHumanHandToFaceFixedHold } from "./IAutoMovieMotionHumanHandToFaceFixedHold";

/** The hold at the face, tagged: fixed seconds or a drawn range. */
export type IAutoMovieMotionHumanHandToFaceHold =
  | IAutoMovieMotionHumanHandToFaceFixedHold
  | IAutoMovieMotionHumanHandToFaceDrawnHold;

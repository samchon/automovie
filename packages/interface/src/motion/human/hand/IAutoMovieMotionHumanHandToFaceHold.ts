import type { IAutoMovieMotionHumanHandToFaceDrawnHold } from "./IAutoMovieMotionHumanHandToFaceDrawnHold";
import type { IAutoMovieMotionHumanHandToFaceFixedHold } from "./IAutoMovieMotionHumanHandToFaceFixedHold";

/**
 * The hold at the face, tagged: fixed seconds or a drawn range.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export type IAutoMovieMotionHumanHandToFaceHold =
  | IAutoMovieMotionHumanHandToFaceFixedHold
  | IAutoMovieMotionHumanHandToFaceDrawnHold;

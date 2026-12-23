/**
 * Two parallel faces a width apart, such as a tab or a zip pull.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandPinchWidth {
  /** The variant's tag. */
  type: "width";

  /** Metres between the two pinched faces, about 0.001 to 0.03. */
  width: number;
}

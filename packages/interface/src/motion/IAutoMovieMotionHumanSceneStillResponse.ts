/** The listener deliberately stays still over the response window. */
export interface IAutoMovieMotionHumanSceneStillResponse {
  /** Discriminator. */
  type: "still";

  /** Seconds of stillness. */
  hold: number;
}

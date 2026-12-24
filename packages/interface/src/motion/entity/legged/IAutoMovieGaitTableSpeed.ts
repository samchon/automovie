/**
 * A change at a stated speed at the reference height, inclusive. The data
 * owner says whether it is measured or authored.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export interface IAutoMovieGaitTableSpeed {
  /** The discriminator. */
  type: "speed";

  /**
   * The change speed at the reference height, metres per second; positive.
   *
   * @exclusiveMinimum 0
   */
  speed: number;
}

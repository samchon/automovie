/**
 * A change at the middle of the two gaits' common speed range.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export interface IAutoMovieGaitTableOverlap {
  /** The discriminator. */
  type: "overlap";
}

/**
 * Horizontal position in world metres for selecting a ground surface or
 * sampling its height.
 */
export interface IAutoMovieGroundQueryPoint {
  /** Finite X in the world metre frame of the queried footprint or heightfield. */
  x: number;

  /** Finite Z in that same world metre frame. */
  z: number;

  /**
   * World Y in metres from which the ground is sought downward: the topmost surface
   * at or below it answers. A thing under a deck states its own height, raised by
   * the step that it can take. Absent, the topmost surface of all answers.
   */
  below?: number;
}

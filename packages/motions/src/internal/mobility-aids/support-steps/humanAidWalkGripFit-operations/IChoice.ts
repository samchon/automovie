/**
 * One admitted grip approach and the largest palm-to-rod miss over its walk.
 */
export interface IChoice {
  /**
   * Distance along the grip rod from its centre, metres.
   */
  offset: number;

  /**
   * Hand approach about the grip axis, degrees.
   */
  angle: number;

  /**
   * Largest palm-to-rod distance over the sampled stations, metres.
   */
  worst: number;
}

/** Noise at one point with its slope there. */
export interface INoiseSlope2 {
  /** The noise, in [-1, 1]. */
  value: number;

  /** Its rate along the first coordinate, per lattice cell. */
  x: number;

  /** Its rate along the second coordinate, per lattice cell. */
  y: number;
}

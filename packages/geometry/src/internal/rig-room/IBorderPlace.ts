/** Where a direction lies around the pole of a measured border. */
export interface IBorderPlace {
  /** Cosine of its angle from the pole. */
  readonly along: number;

  /** Its part toward the azimuth 0. */
  readonly first: number;

  /** Its part toward the azimuth of 90 degrees. */
  readonly second: number;

  /** Length of both parts together, the sine of its angle from the pole. */
  readonly out: number;

  /** Angle from the pole, degrees. */
  readonly angle: number;

  /** Azimuth, degrees, from 0 to 360. At the pole itself it is 0. */
  readonly azimuth: number;
}

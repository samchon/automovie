/** A swing beside the measured border of its ball. */
export interface ISwingReach {
  /** Angle of the turned twist axis from the pole, degrees. */
  readonly angle: number;

  /** Its azimuth around the pole, from 0 to 360 degrees. At the pole itself it is 0. */
  readonly azimuth: number;

  /** Greatest angle that the border admits at this azimuth, degrees. */
  readonly most: number;
}

/** Noise, white between minus one and one. Each noise of a graph is its own. */
export interface IAutoMovieSoundNodeNoise {
  /** Discriminator. */
  readonly type: "noise";

  /**
   * Power of the frequency to which its power spectrum is proportional over the
   * heard range: 0 is white, -1 pink and -2 brown, which is duller. The noise is as
   * loud as white noise whatever it says.
   *
   * @default 0
   */
  readonly power?: number;
}

/** A stretch that ends at its mark after a stated length. */
export interface IAutoMovieSpeedProfileDistance {
  /** The discriminator. */
  kind: "distance";

  /** Its length along the path, metres, positive. */
  length: number;

  /** The speed at its end, metres per second, at least 0: 0 for a stop. */
  speed: number;

  /**
   * Speed ceiling in metres per second, positive and at least entry/end
   * speeds; a short stretch can peak below it.
   */
  cap: number;
}

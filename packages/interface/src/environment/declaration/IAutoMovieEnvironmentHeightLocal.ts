/** A height above the content's origin. */
export interface IAutoMovieEnvironmentHeightLocal {
  /** Discriminator. */
  type: "local";

  /** Metres along the content's `+Y`. */
  height: number;
}

/** The height at which an anchor of another entry lies. */
export interface IAutoMovieEnvironmentHeightAnchor {
  /** Discriminator. */
  type: "anchor";

  /** The anchor, such as `house/ground/front-door`. */
  anchor: string;
}

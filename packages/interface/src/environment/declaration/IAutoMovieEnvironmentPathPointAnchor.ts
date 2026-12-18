/** A point at an anchor's place and height, such as a building's front door. */
export interface IAutoMovieEnvironmentPathPointAnchor {
  /** Discriminator. */
  type: "anchor";

  /** The anchor, such as `house/ground/front-door`. */
  anchor: string;
}

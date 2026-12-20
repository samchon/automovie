/** A point at an anchor's place and height, such as a building's front door. */
export interface IAutoMovieEnvironmentPathPointAnchor {
  /** Discriminator. */
  type: "anchor";

  /** The owning entry and its nested anchor ids. */
  anchor: readonly [entry: string, ...anchors: string[]];
}

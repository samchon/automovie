/** The height at which an anchor of another entry lies. */
export interface IAutoMovieEnvironmentHeightAnchor {
  /** Discriminator. */
  type: "anchor";

  /** The owning entry and its nested anchor ids. */
  anchor: readonly [entry: string, ...anchors: string[]];
}

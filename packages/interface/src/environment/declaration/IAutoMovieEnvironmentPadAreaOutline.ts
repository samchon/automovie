import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";

/** A stated outline. */
export interface IAutoMovieEnvironmentPadAreaOutline {
  /** Discriminator. */
  type: "outline";

  /** The area, without holes. */
  outline: IAutoMovieEnvironmentOutline;

  /**
   * Anchor in whose upright frame the outline lies; the terrain's own frame when
   * absent.
   */
  on?: readonly [entry: string, ...anchors: string[]];
}

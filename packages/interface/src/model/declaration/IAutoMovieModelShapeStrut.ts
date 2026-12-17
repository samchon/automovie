import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A straight round bar between two anchors, such as a leg, rail, spoke or shaft.
 *
 * The anchors give its length and place, so no connection places it. Its local
 * Y runs from `from` to `to` with the origin midway.
 */
export interface IAutoMovieModelShapeStrut {
  /** Discriminator. */
  type: "strut";

  /**
   * Radius in metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

  /** Centre of the first end; its orientation is ignored. */
  from: IAutoMovieModelAnchor;

  /** Centre of the second end; its orientation is ignored. */
  to: IAutoMovieModelAnchor;

  /** Adds hemispherical ends beyond the two anchors; flat when absent. */
  round?: boolean;
}

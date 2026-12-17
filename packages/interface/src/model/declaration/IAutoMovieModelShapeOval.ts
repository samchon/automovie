import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A bar of oval section between two anchors, with domed ends, as one convex
 * cell: an animal's trunk, a bolster.
 *
 * The anchors give its length and place, so no connection places it. Its local
 * `+Y` runs from `from` to `to` with the origin midway, and its X is the model's
 * lateral X made square to that.
 */
export interface IAutoMovieModelShapeOval {
  /** Discriminator. */
  type: "oval";

  /** Centre of the first section; its orientation is ignored. */
  from: IAutoMovieModelAnchor;

  /** Centre of the last section; its orientation is ignored. */
  to: IAutoMovieModelAnchor;

  /**
   * Semi-axis along local X, metres.
   *
   * @exclusiveMinimum 0
   */
  across: number;

  /**
   * Semi-axis along local Z, metres.
   *
   * @exclusiveMinimum 0
   */
  along: number;

  /** Depth of the dome beyond `from`, metres; flat when absent. */
  start?: number;

  /** Depth of the dome beyond `to`, metres; flat when absent. */
  end?: number;

  /**
   * Corners round each section.
   *
   * @type uint32
   * @minimum 3
   */
  sides: number;

  /**
   * Bands of each dome from its section to its pole.
   *
   * @type uint32
   * @minimum 1
   */
  latitudes: number;
}

import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelLengthShare } from "./IAutoMovieModelLengthShare";
import type { IAutoMovieModelOvalSection } from "./IAutoMovieModelOvalSection";

/**
 * A bar of oval section between two anchors, with domed ends, as one convex
 * cell: an animal's trunk, a bolster.
 *
 * The anchors give its length and place, so no connection places it. Its local
 * `+Y` runs from `from` to `to` with the origin midway, and its X, which the
 * section's `across` lies along, is the model's lateral X made square to that.
 */
export interface IAutoMovieModelShapeOval extends IAutoMovieModelOvalSection {
  /** Discriminator. */
  type: "oval";

  /** Centre of the first section; its orientation is ignored. */
  from: IAutoMovieModelAnchor;

  /** Centre of the last section; its orientation is ignored. */
  to: IAutoMovieModelAnchor;

  /**
   * Depth of the dome beyond `from`, metres or a share of the bar's length; flat
   * when absent.
   */
  start?: number | IAutoMovieModelLengthShare;

  /**
   * Depth of the dome beyond `to`, metres or a share of the bar's length; flat
   * when absent.
   */
  end?: number | IAutoMovieModelLengthShare;

  /**
   * Corners round each section. Absent, the fewest whose sides stay within a
   * millimetre of the surface and turn at most 20 degrees from one to the next.
   *
   * @type uint32
   * @minimum 3
   */
  sides?: number;

  /**
   * Bands of each dome from its section to its pole; chosen as `sides` are when
   * absent.
   *
   * @type uint32
   * @minimum 1
   */
  latitudes?: number;
}

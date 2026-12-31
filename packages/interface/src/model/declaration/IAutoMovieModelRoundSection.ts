import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";
import type { IAutoMovieModelOvalSection } from "./IAutoMovieModelOvalSection";

/**
 * A regular polygon or a part of one, as a level section of a loft: a cup's rim,
 * one panel of a basket.
 *
 * Its corners run from `+X` toward `+Z` at equal steps. It gives `segments`
 * corners round the whole circle, else one more.
 */
export interface IAutoMovieModelRoundSection extends Pick<IAutoMovieModelOvalSection, "middle"> {
  /** Height along local Y, metres. */
  y: number;

  /**
   * Distance of the corners from the axis, metres, positive; `x` and `z` apart
   * for an oval.
   */
  radius: number | Readonly<Record<"x" | "z", number>>;

  /**
   * Sides over `arc`. Absent, as many as the loft's other sections have; where
   * none of them states a number, the fewest that stay within a millimetre of the
   * widest section and turn at most 20 degrees from one to the next.
   *
   * @type uint32
   * @minimum 1
   */
  segments?: number;

  /** Part of the circle the corners cover; the whole circle from `+X` when absent. */
  arc?: IAutoMovieModelShapeTube.IArc;

  /** Corners that stand at another distance, such as a spout's. */
  at?: readonly IAutoMovieModelRoundSection.ICorner[];
}
export namespace IAutoMovieModelRoundSection {
  /** One displaced corner. */
  export interface ICorner {
    /** Angle of one of the section's corners, degrees from `+X` toward `+Z`. */
    angle: number;

    /**
     * Its distance from the axis, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;
  }
}

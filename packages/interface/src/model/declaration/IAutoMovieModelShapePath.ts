import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelBow } from "./IAutoMovieModelBow";
import type { IAutoMovieModelEllipticArc } from "./IAutoMovieModelEllipticArc";
import type { IAutoMovieModelPoint } from "./IAutoMovieModelPoint";

/**
 * Bars from each point to the next, all round or all flat: a hoop, a bent handle, a
 * coiled rope, a strap over a shoulder. Each bar is one cell, in order of the points.
 *
 * Two flat bars are mitred where they meet and share their corners there. Where a bar is
 * too short for the mitre of its turn, both end square.
 */
export interface IAutoMovieModelShapePath {
  /** Discriminator. */
  type: "path";

  /**
   * Centres of the bars' ends, metres: two or more, or three when `closed`.
   *
   * @minItems 1
   */
  points: readonly (IAutoMovieModelPoint | IAutoMovieModelEllipticArc | IAutoMovieModelBow)[];

  /**
   * Radius of round bars in metres. State this or `section`.
   *
   * @exclusiveMinimum 0
   */
  radius?: number;

  /** Flat bars in place of round ones, such as a strap or a ribbon. */
  section?: IAutoMovieModelShapePath.ISection;

  /** Joins the last point to the first; open when absent. */
  closed?: boolean;

  /** Adds hemispherical ends to every round bar; flat when absent. */
  round?: boolean;
}

/** How the bars of a flat path lie. */
export namespace IAutoMovieModelShapePath {
  /** The rectangle across a flat path. */
  export interface ISection {
    /**
     * The wider side of the rectangle, metres.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * Its other side, metres.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;

    /**
     * The direction the width lies along, of any nonzero length, made square to every
     * bar. It is read in the axes of the points. No bar may run along it.
     */
    across: IAutoMovieVector3;
  }
}

import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A taut line laid again between its two ends at every joint value: round, such
 * as a bowstring, a sling's cord or a trace, or flat, such as a strap or an
 * elastic band.
 */
export interface IAutoMovieModelLine {
  /** Id of the part that draws the line, unique among the parts. */
  id: string;

  /** One end; its orientation is ignored. */
  from: IAutoMovieModelLine.IEnd;

  /** The other end; its orientation is ignored. */
  to: IAutoMovieModelLine.IEnd;

  /**
   * Radius in metres. State this or `section`.
   *
   * @exclusiveMinimum 0
   */
  radius?: number;

  /** A flat line in place of a round one. */
  section?: IAutoMovieModelLine.ISection;

  /**
   * Rest length in metres; the line is slack when its ends are closer. Absent,
   * it is never slack.
   *
   * @minimum 0
   */
  length?: number;

  /**
   * Flat sRGB swatch; a mid grey when absent.
   *
   * @pattern ^#[0-9A-Fa-f]{6}$
   */
  color?: string;

  /**
   * Density relative to the parts; 1 when absent.
   *
   * @exclusiveMinimum 0
   */
  density?: number;

  /**
   * Measured share of the total mass, as a part states it.
   *
   * @minimum 0
   */
  share?: number;
}

/** Where a line is made fast, and how a flat one lies. */
export namespace IAutoMovieModelLine {
  /**
   * The rectangle across a flat line.
   *
   * Follows `Plane` of build123d's `geometry.py`, which makes `x_dir` square to
   * the line that `z_dir` runs along.
   */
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
     * The direction the width lies along, of any nonzero length, made square to
     * the line at every joint value. It is read in the axes in which `from` reads
     * its `offset`, or in its site's for a `contact`, and turns with what `from` is
     * fixed to. The width cannot lie along the line itself.
     */
    across: IAutoMovieVector3;
  }

  /** A line's end, optionally held by a site. */
  export interface IEnd extends IAutoMovieModelAnchor {
    /**
     * For an anchor with a `contact`, the metres the line runs on beyond the
     * site. The site's `+X` then follows the line.
     *
     * @minimum 0
     */
    overhang?: number;
  }
}

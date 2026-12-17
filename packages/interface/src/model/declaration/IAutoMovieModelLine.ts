import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A taut round line laid again between its two ends at every joint value: a
 * bowstring, a sling's cord, a trace.
 */
export interface IAutoMovieModelLine {
  /** Id of the part that draws the line, unique among the parts. */
  id: string;

  /** One end; its orientation is ignored. */
  from: IAutoMovieModelLine.IEnd;

  /** The other end; its orientation is ignored. */
  to: IAutoMovieModelLine.IEnd;

  /**
   * Radius in metres.
   *
   * @exclusiveMinimum 0
   */
  radius: number;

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

/** Where a line is made fast. */
export namespace IAutoMovieModelLine {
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

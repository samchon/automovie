import type { AutoMovieVector2Tuple } from "../../geometry/primitive/AutoMovieVector2Tuple";
import type { IAutoMovieConstructionAxis } from "../chart/IAutoMovieConstructionAxis";

/**
 * A part drawn as a surface through closed curves in the section planes of its
 * axis: a triangular beam, a star-shaped stem, a bow with one flat side, a
 * five-lobed fruit or a tube.
 *
 * Every loop runs through its own sections. A section is a closed outline of
 * any number of knots, given in the plane's `u` and `v`; between two corners
 * the outline is one smooth cubic, and two corners in a row are joined by a
 * straight line. Along the stations the outline runs smoothly through its
 * sections, a straight line where there are two. A drawing keeps between two
 * neighbouring sections what both state, so equal sections stay level. A
 * construction follows the natural cubic through all, which swings out beside a slope.
 */
export interface IAutoMovieConstructionLoft {
  /** Discriminator. */
  type: "loft";

  /** The part's name, unique in its tree. */
  name: string;

  /** Section plane at each station. */
  axis: IAutoMovieConstructionAxis;

  /**
   * Closed surfaces of the part, one for a full body and one more for each
   * channel through it.
   *
   * @minItems 1
   */
  loops: IAutoMovieConstructionLoft.ILoop[];
}

/** Named shapes of `IAutoMovieConstructionLoft`. */
export namespace IAutoMovieConstructionLoft {
  /**
   * One closed surface through its sections. Its faces are named
   * `part/loop.0`, `part/loop.1` and so on: one face when no section has a
   * corner, otherwise one between every two corners, counted from the first
   * joined knot in the direction of the outline.
   */
  export interface ILoop {
    /** The loop's name, unique in the part. */
    name: string;

    /** True for a channel, whose surface faces into it. Omit for a body. */
    hole?: boolean;

    /**
     * Sections by strictly increasing station, at least two. All outlines run
     * the same way round.
     *
     * @minItems 2
     */
    sections: ISection[];

    /**
     * Paths of marked knots between the sections. The surface passes through
     * them, and what they change fades out towards the neighbouring marks.
     * A loop with one mark moves as a whole.
     */
    guides?: IGuide[];
  }

  /** The outline at one station. */
  export interface ISection {
    /** Station along the axis, metres. */
    station: number;

    /**
     * Knots in order round the outline, at least three, or one knot at the
     * first or last section, where the surface then closes in that point.
     *
     * @minItems 1
     */
    outline: IKnot[];
  }

  /** One point of an outline. */
  export interface IKnot {
    /** Point in the section plane, metres along `u` and `v`. */
    point: AutoMovieVector2Tuple;

    /** True where the outline turns sharply. Omit for a smooth passage. */
    corner?: boolean;

    /**
     * Name that joins this knot to the knot of the same name in every other
     * section. Each section carries the same marks in the same order. When no
     * knot has a mark, sections with equally many corners join them in order;
     * all others join their first knots.
     */
    mark?: string;
  }

  /** Path of one mark between the sections. */
  export interface IGuide {
    /** Mark that follows the path. */
    mark: string;

    /**
     * Points the mark passes, at stations inside the loop and away from its
     * sections, strictly increasing.
     *
     * @minItems 1
     */
    points: IGuidePoint[];
  }

  /** One point of a guide. */
  export interface IGuidePoint {
    /** Station along the axis, metres. */
    station: number;

    /** Point in the section plane there, metres along `u` and `v`. */
    point: AutoMovieVector2Tuple;
  }
}

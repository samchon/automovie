import type { IAutoMovieConstructionNode } from "../assembly/IAutoMovieConstructionNode";
import type { IAutoMovieConstructionChartPoint } from "../chart/IAutoMovieConstructionChartPoint";

/**
 * One smooth surface laid between closed curves on the faces of any number of
 * parts. The faces lose what lies on the patch's side of their curves, and the
 * patch closes what is left open.
 *
 * One curve closes a hole, two join a spout to a pot or a tube to a frame, and
 * three or more join branches at a fork. Each stretch of a curve states how the
 * patch leaves the face: at the position alone, which is a crease, along its
 * tangent plane, or with its curvature too. What the drawn patch reached is
 * measured and reported where it misses the deviation.
 *
 * A patch that cannot be laid leaves the parts as they were, with one
 * diagnostic. Curves that cross each other or run round their face the wrong
 * way have none.
 */
export interface IAutoMovieConstructionPatch {
  /** Discriminator. */
  type: "patch";

  /** The patch's name, unique in its tree: it owns the patch's vertices. */
  name: string;

  /**
   * The solids whose faces the patch joins, each a whole subtree.
   *
   * @minItems 1
   */
  parts: IAutoMovieConstructionNode[];

  /**
   * The closed curves the patch spans.
   *
   * @minItems 1
   */
  boundaries: (
    | IAutoMovieConstructionPatch.IEnd
    | IAutoMovieConstructionPatch.ILoop
  )[];

  /**
   * Largest distance in metres at which the drawn patch may stand from the
   * smooth surface, and its boundary's chords from their curves.
   *
   * @exclusiveMinimum 0
   */
  deviation: number;

  /**
   * Most vertices the patch may take. One that needs more keeps this many and
   * reports the deviation it reached.
   *
   * @minimum 3
   * @multipleOf 1
   */
  vertices: number;
}

/** The curves of a patch. */
export namespace IAutoMovieConstructionPatch {
  /**
   * How a patch continues a face across its curve: the position alone, the
   * tangent plane, or the tangent plane and the curvature.
   */
  export type Keep = "position" | "tangent" | "curvature";

  /** A curve round an open end of a face, which loses the stations before it. */
  export interface IEnd extends IBoundary {
    /** Discriminator. */
    type: "end";

    /** The end the patch lies on. */
    end: "bottom" | "top";

    /**
     * Distances in metres from that end into the face, at uniform phases from
     * phase zero. One value is a level ring, and zero is the end itself. Three
     * or more define their periodic cubic, such as an end that leaves room for
     * its neighbours.
     *
     * @minItems 1
     */
    insets: number[];
  }

  /** A closed curve within a face, which loses the inside. */
  export interface ILoop extends IBoundary {
    /** Discriminator. */
    type: "loop";

    /**
     * Points of the curve in either order, joined by their periodic cubic at
     * uniform parameters. Phases run on continuously and do not jump by a turn.
     *
     * @minItems 3
     */
    points: IAutoMovieConstructionChartPoint[];
  }

  /** What every curve states. */
  export interface IBoundary {
    /** The face the curve lies on, by its name in the parts' subtrees. */
    face: string;

    /** How the patch continues the face. */
    keep: Keep;

    /**
     * Stretches that keep something else. A later one holds where two overlap.
     * Absent, the whole curve keeps the same.
     */
    stretches?: IStretch[];
  }

  /** One stretch of a curve. */
  export interface IStretch {
    /**
     * First and last parameter in radians, one turn round the curve: the phase
     * of an end, or `2 pi k / points.length` at point `k` of a loop. The
     * stretch runs forward from the first and may pass the full turn.
     */
    from: number;

    /** Last parameter, greater than the first by at most one turn. */
    to: number;

    /** How the patch continues the face there. */
    keep: Keep;
  }
}

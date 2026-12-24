import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieModelOutlinePoint } from "./IAutoMovieModelOutlinePoint";
import type { IAutoMovieModelShapeLoft } from "./IAutoMovieModelShapeLoft";

/**
 * A drawn net: families of strings over one panel, such as a tennis net, the string
 * bed of a racket, a fence, a hammock or the basket under a hoop. It has no mass and
 * no collider.
 *
 * The strings of a family run one way at equal gaps, and two families or more cross.
 * A square net on a hexagonal frame is
 *
 *     { type: "net", width: 0.002, depth: 0.002,
 *       panel: { outline: [{ center: { x: 0, y: 0 }, radii: { x: 1, y: 1 },
 *         from: 0, to: 360, segments: 6 }] },
 *       strings: [{ along: { x: 0, y: 1 }, pitch: 0.05 },
 *         { along: { x: 1, y: 0 }, pitch: 0.05 }] }
 *
 * A net whose meshes have another form, such as hexagons, is a `pattern` that repeats
 * one mesh in rows. One rope along a line of its own is an `extrusion` with a `course`.
 */
export interface IAutoMovieModelShapeNet {
  /** Discriminator. */
  type: "net";

  /**
   * A string's width in the panel's surface, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * A string's depth square to the surface, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;

  /** What the strings cover. */
  panel: IAutoMovieModelShapeNet.IOpening | IAutoMovieModelShapeNet.ISurface;

  /**
   * The families of strings.
   *
   * @minItems 1
   */
  strings: readonly IAutoMovieModelShapeNet.IFamily[];

  /**
   * Weaves the strings: at every crossing one passes half its depth before the
   * surface and the other half its depth behind it, and by turns along each string.
   * Round a closed surface the turns meet where every family has an even number of
   * gaps. Without it every string stays at its `offset`.
   */
  weave?: true;
}
export namespace IAutoMovieModelShapeNet {
  /**
   * A flat opening in the part's plane of X and Y. Every string is straight and ends on
   * the outline, and the outline itself has none.
   */
  export interface IOpening {
    /**
     * The outline. On one whole ellipse the strings end on the ellipse itself, not on
     * the edges it is drawn with.
     */
    outline: readonly IAutoMovieModelOutlinePoint[];

    /** Openings in it, which no string crosses. */
    holes?: readonly (readonly IAutoMovieModelOutlinePoint[])[];
  }

  /**
   * A surface through sections, as a `loft` without a thickness: two edges for a net
   * between four corners, level rings for a basket. It is ruled straight from each
   * point of a section to the same point of the next, and its front is on the side
   * from which the points run to the right where the sections run up.
   */
  export interface ISurface {
    /**
     * The sections in order, metres, with equal point counts of two or more.
     *
     * @minItems 2
     */
    sections: readonly IAutoMovieModelShapeLoft.Section[];

    /** Joins the last point of each section to its first; open when absent. */
    closed?: boolean;
  }

  /** Strings that run one way at equal gaps. State `pitch` or `gaps`. */
  export interface IFamily {
    /**
     * The way the strings run, of any length. On an opening these are X and Y. On a
     * surface X is a share of the way along a section and Y a share of the way from the
     * first section to the last, so `{ x: 0, y: 1 }` runs from section to section,
     * `{ x: 1, y: 0 }` along them, and `{ x: 0.25, y: 1 }` gains a quarter of a section
     * on its way.
     */
    along: IAutoMovieVector2;

    /**
     * Greatest distance between neighbouring strings, metres: square to them on an
     * opening, along the sections or from section to section on a surface. As few
     * equal gaps as keep it are laid.
     *
     * @exclusiveMinimum 0
     */
    pitch?: number;

    /**
     * Equal gaps over the panel. An opening has one string fewer, for its own edges
     * have none. A surface has strings on both its edges too, and as many as gaps
     * round a closed one.
     *
     * @type uint32
     * @minimum 1
     */
    gaps?: number;

    /** How far the strings stand before the surface, metres; on it when absent. */
    offset?: number;

    /** Lowers both ends of every string, as they enter a frame; level when absent. */
    seat?: ISeat;
  }

  /** The lowered end of a string. */
  export interface ISeat {
    /**
     * Length over which a string descends to its end, metres.
     *
     * @exclusiveMinimum 0
     */
    length: number;

    /** How far its end lies behind the rest, metres. */
    depth: number;
  }
}

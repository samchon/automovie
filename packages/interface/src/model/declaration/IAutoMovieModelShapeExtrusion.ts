import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieMotionSpatialPath } from "../../motion/command/movement/IAutoMovieMotionSpatialPath";
import type { IAutoMovieKeyedChain } from "./IAutoMovieKeyedChain";
import type { IAutoMovieModelCoursePath } from "./IAutoMovieModelCoursePath";
import type { IAutoMovieModelEdge } from "./IAutoMovieModelEdge";
import type { IAutoMovieModelElement } from "./IAutoMovieModelElement";
import type { IAutoMovieModelOutlinePoint } from "./IAutoMovieModelOutlinePoint";
import type { IAutoMovieModelShapeStrut } from "./IAutoMovieModelShapeStrut";

/**
 * A flat outline with optional holes, given a thickness along local Z and
 * centred on it: a board, a bracket, a wall with a window. With `wall` it is the
 * wall along the outline alone: a square pipe, a channel, a housing with a slot.
 * With `course` the outline runs along a bent line instead and may change its size on
 * the way: the tube of a trumpet out into its bell, a curved handle, a gutter, a rail.
 *
 * A convex outline without holes is one solid, or one for each straight length of its
 * course. Any other outline is split into convex cells, so mass and colliders keep its
 * recesses and holes open.
 */
export interface IAutoMovieModelShapeExtrusion {
  /** Discriminator. */
  type: "extrusion";

  /** The outer ring in order round it; its last point joins its first. */
  outer: readonly IAutoMovieModelOutlinePoint[];

  /** Rings of openings through the whole depth, inside `outer` and apart. */
  holes?: readonly (readonly IAutoMovieModelOutlinePoint[])[];

  /**
   * Append round openings on a square grid within a disc. Keep each
   * opening inside the outline and apart from all other openings. Omit
   * when the extrusion has a `wall`.
   */
  holeGrid?: IAutoMovieModelShapeExtrusion.IHoleGrid;

  /**
   * Rectangles whose union opens through the depth. They may share sides
   * or overlap. Keep the union inside `outer` and apart from other holes.
   */
  rectangularHoles?: readonly IAutoMovieModelShapeExtrusion.IRectangle[];

  /** Optional keyed outer chain alternative supplying stable segment identities for side faces and paint zones. */
  readonly keyedOuter?: IAutoMovieKeyedChain;

  /** Optional keyed hole chains through the whole depth, inside the outer outline and apart. */
  readonly keyedHoles?: readonly IAutoMovieKeyedChain[];

  /** Optional surface finish or colour zones attached to extruded side faces by segment key. */
  readonly paintZones?: readonly IAutoMovieModelShapeExtrusion.IPaintZone[];

  /**
   * Keeps only a wall within the outline, one thickness everywhere, and leaves the
   * rest open through the whole depth. Every corner of the wall's inner side is
   * sharp where the outline's own rounding is tighter than the thickness.
   * It takes the place of `holes`: the opening is hole `0` for an anchor.
   */
  wall?: IAutoMovieModelShapeExtrusion.IWall;

  /**
   * Thickness along local Z, metres. State this or `course`.
   *
   * @exclusiveMinimum 0
   */
  depth?: number;

  /**
   * Rounds the edges between the outline and both flat ends, those of its holes and its wall
   * too. The corners of the outline round by its own arcs. Beside a `depth` more than twice
   * its radius, and not beside a `weight`. Absent, these edges are sharp.
   */
  edge?: IAutoMovieModelEdge;

  /** The line the outline runs along, in place of `depth`. */
  course?: IAutoMovieModelShapeExtrusion.ICourse;

  /**
   * Leaves the size of the outline open. It is drawn larger or smaller about its origin,
   * holes and all, until the whole solid has this mass: the thickness of a curved handle
   * that was weighed and not measured. The thickness of a `wall`, the course and the scales
   * along it stay as stated.
   */
  weight?: Omit<IAutoMovieModelShapeStrut.IWeight, "minimum">;
}
export namespace IAutoMovieModelShapeExtrusion {
  /**
   * At every pair of integers (i, j) with i² + j² ≤ rings², place a hole
   * at the centre plus (i, j) times the pitch. Number the holes after
   * the explicit ones by increasing i, then increasing j.
   */
  export interface IHoleGrid {
    /** Centre in the outline's XY plane, in metres. Defaults to the origin. */
    readonly center?: IAutoMovieVector2;

    /**
     * Radius of the disc of centres in pitches. Zero leaves the centre hole.
     *
     * @type uint32
     * @minimum 0
     */
    readonly rings: number;

    /**
     * Distance between neighbouring centres along X or Y in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly pitch: number;

    /**
     * Radius to the vertices of each opening in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /**
     * Sides of each regular polygon, with its first vertex toward +X.
     *
     * @type uint32
     * @minimum 3
     */
    readonly segments: number;
  }

  /** Axis-aligned opening in the plane of the outline. */
  export interface IRectangle {
    /** Horizontal coordinate of the centre, metres. */
    readonly x: number;

    /** Vertical coordinate of the centre, metres. */
    readonly y: number;

    /**
     * Extent along X, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Extent along Y, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly height: number;
  }

  /**
   * A line for the outline to run along. The outline lies square to it with its origin on
   * it, and is seen against the direction in which the line runs.
   */
  export interface ICourse {
    /**
     * The line, in the part's frame. Straights and arcs start at the part's origin toward
     * `+Z` and turn about `+Y`, so the outline's X points to the side they turn to and its
     * Y stays `+Y`. A `points` path runs anywhere, and its corners are mitred.
     */
    along: IPieces | IAutoMovieMotionSpatialPath;

    /**
     * Straight lengths for each piece, or from each point of a path to the next. Absent,
     * the fewest that keep every corner of the outline within a millimetre of its way and
     * turn at most 20 degrees from one to the next.
     *
     * @type uint32
     * @minimum 1
     */
    segments?: number;

    /**
     * The size of the outline at places along the line, in their order. It changes evenly
     * with the way between two of them and stays as it is before the first and beyond the
     * last. Absent, the outline has its stated size all along.
     *
     * @minItems 1
     */
    stations?: readonly IStation[];
  }

  /** Straights and arcs in one plane. */
  export interface IPieces {
    /**
     * The pieces in order, each going on where the one before it ends.
     *
     * @minItems 1
     */
    pieces: IAutoMovieModelCoursePath["pieces"];

    /** States that they end where they start. */
    closed?: true;
  }

  /** The size of the outline at one place of its course. */
  export interface IStation {
    /**
     * Number of the piece or of the path's point from 0, with a fraction for the way on to
     * the next. The end is the number of the pieces.
     *
     * @minimum 0
     */
    at: number;

    /**
     * What the coordinates of the outline and its holes are multiplied by, alike or along X
     * and Y. Zero runs it out to a point.
     *
     * @minimum 0
     */
    scale: number | IAutoMovieVector2;
  }

  /**
   * The wall along an outline.
   *
   * Follows `offset` of build123d, which moves a line by an `amount` toward one
   * side and either closes it with the line itself or leaves it open.
   */
  export interface IWall {
    /**
     * Measured square to the outline, metres.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;

    /**
     * `outer` is a run whose last point does not join its first, and the wall ends
     * there square to the run: a C channel, a case with a mouth. It lies to the left
     * of the run seen with X to the right and Y up, which is inside a run that goes
     * round counter-clockwise. Absent, the outline is a ring and the wall lies
     * inside it.
     */
    open?: true;
  }

  /** One surface finish or flat colour zone attached to an extruded side face by segment key. */
  export interface IPaintZone {
    /** Paint zone identifier unique within the extrusion. */
    readonly id: string;

    /** Key of the outline segment whose extruded side face carries this zone. */
    readonly segment: string;

    /** Optional material identifier override. */
    readonly material?: string;

    /** Optional flat sRGB colour swatch override. */
    readonly color?: IAutoMovieModelElement["color"];
  }
}

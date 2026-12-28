import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieModelSpace } from "./AutoMovieModelSpace";
import type { IAutoMovieModelCourseLine } from "./IAutoMovieModelCourseLine";

/**
 * A frame authored on a part: the edge, face or point a connection, joint, site
 * or line takes hold of.
 *
 * The frame starts at the part's local frame and applies, in this order, the
 * starting point (one field from `align` to `farthest`), `spread`, `offset`,
 * `moves`, one of `turn`, `facing` and `until`, and `reach`. A leg's place under a table's corner is `{ part:
 * "top", align: { x: "min", y: "min", z: "max" }, offset: { x: 0.05, z: -0.05 }
 * }`; the third of five spokes is `{ part: "hub", turn: { y: 144 }, reach: {
 * x: 0.03 } }`.
 *
 */
export interface IAutoMovieModelAnchor {
  /**
   * The part the frame is fixed to, or `null` for the model's own frame: `+Y`
   * up, `+Z` the front, the origin on the floor of a thing that stands on one. A
   * string is always a literal local part id. A path addresses an assembly
   * member or an authored feature. A bar's +Y follows its two endpoints.
   */
  part: string | IAutoMovieModelAnchor.IPart | null;

  /**
   * Which copy of the repeated part `part` names by the id it was declared with,
   * or which frame of the course `part: null` takes in a repeated part.
   *
   * - `"next"`, in a part repeated with it, is the copy after its own: a rail runs
   *   to the next post. On an `oval` or `circle` the last copy's next is the
   *   first; on other courses that part has none, but the course's frame after the
   *   last copy lies one more step on. Of copies that share a length, only those
   *   of `space: "start"` leave that step.
   * - `"first"` and `"last"` are taken anywhere: a flat bar runs behind all the
   *   bars of a cell.
   * - `"base"`, only beside `part: null`, is the frame the course starts from, the
   *   repeat's `at`: the floor under every step of a stair.
   */
  copy?: "next" | "first" | "last" | "base";

  /**
   * A point of the part's local bounds, per axis. An axis left out keeps the
   * part's local origin. On a bar between two anchors, such as a `strut` or
   * `oval`, `y` runs from its first anchor to its second, without the round or
   * domed ends beyond them. `"center"` is midway between the bounds, `"centroid"`
   * the centre of the part's volume and `share` a place from 0 at the least bound
   * to 1 at the greatest. On the model's own frame, the bounds are the whole
   * model's, which only a joint or site can ask for.
   */
  align?: Readonly<
    Partial<
      Record<
        "x" | "y" | "z",
        "min" | "center" | "centroid" | "max" | { readonly share: number }
      >
    >
  >;

  /**
   * A place along a long part: a share of a `bar`, `strut`, `oval` or line, an edge of
   * an extrusion, a section of a solid `loft`, an angle on an arc of a `path` or a
   * distance along the `course` of an extrusion. Its frame has `+X` along the part and
   * `+Y` out of the section.
   */
  station?: IAutoMovieModelAnchor.IStation;

  /**
   * The middle of a limb of an `extrusion`, between one of its holes and its
   * outline. Its frame has `+X` along the limb toward the greater coordinate and
   * `+Y` out of the stated face.
   */
  limb?: IAutoMovieModelAnchor.ILimb;

  /**
   * A joint or site whose frame is the starting frame. Beside a `part` that is an
   * `assembly`, a name this model does not declare is one of the assembled
   * model's, at rest.
   *
   * Joints and sites share one lookup namespace here (as in `loop` couplings,
   * landmark sources and `frame` symmetries), so a joint and a site must not
   * reuse the same name when referenced through `contact`.
   */
  contact?: string;

  /**
   * The point of the part's solids that reaches the floor first when the model
   * turns about a stated axis. Its frame has `+X` along the axis and `+Y` down
   * into the floor at that moment. A part that lies under the floor before it
   * turns answers with its lowest point, beside a finding.
   */
  touch?: IAutoMovieModelAnchor.ITouch;

  /**
   * The end of a straight line. On a surface its frame is the one `nearest`
   * gives there, on a plane the plane's own, and at a distance the part's.
   */
  cast?: IAutoMovieModelAnchor.ICast;

  /**
   * The point of the part's surface nearest another anchor. Its frame has `+Y`
   * out of the surface and `+X` along the part's own `+Y`, or along its own `+X`
   * where `+Y` leaves the surface.
   */
  nearest?: IAutoMovieModelAnchor;

  /**
   * The part's point farthest in this direction of the model's axes at rest, in
   * the part's own axes. A flat face square to the direction gives one of its
   * corners, so take its middle by `align`.
   */
  farthest?: IAutoMovieVector3;

  /**
   * One of several places spread evenly over a disc round the starting point, as
   * an arrow in a quiver's mouth, or along a line through it, as a string over a
   * nut, or from it to another anchor. Comes before `offset` and keeps the
   * frame's axes.
   */
  spread?: IAutoMovieModelAnchor.ISpread;

  /** Shift from the starting point, metres along the starting frame's axes. */
  offset?: Readonly<Partial<IAutoMovieVector3>>;

  /**
   * Shifts and turns by measures the model finds itself, one after another, each in
   * the axes the ones before it left. A hip that stands at the height its leg needs
   * takes `[{ by: "hip", slide: { x: 0, y: 1, z: 0 } }]`.
   */
  moves?: readonly IAutoMovieModelAnchor.Move[];

  /**
   * Turn after the offset, degrees about X, then the turned Y, then the turned
   * Z, as build123d's `Rotation` orders them. Exclusive with `facing`.
   */
  turn?: Readonly<Partial<IAutoMovieVector3>>;

  /** Orientation stated by two directions instead of angles. */
  facing?: IAutoMovieModelAnchor.IFacing;

  /**
   * Turn after the offset that ends where a point first lies on a plane, as an
   * oar is lowered until its blade meets the water. Exclusive with `turn` and
   * `facing`.
   */
  until?: IAutoMovieModelAnchor.IUntil;

  /** Shift after the turn, metres along the turned axes. */
  reach?: Readonly<Partial<IAutoMovieVector3>>;

  /**
   * The axes `offset`, `moves`, `turn`, `facing` and `until` are read in: the part's own,
   * or the model's at rest. The part's when absent. The child's anchor of the
   * connection that places a part takes no `model`, since that connection
   * decides how the part lies.
   */
  axes?: "part" | "model";
}

/** Starting frames and orientations of an anchor. */
export namespace IAutoMovieModelAnchor {
  /** Feature ordinals follow authored order, independent of collision decomposition. */
  export interface IPart {
    readonly path: readonly [string, ...string[]];
    /**
     * Omit for the whole part. An unknown name or ordinal is an error, and what is placed
     * by it is left out.
     */
    readonly feature?: string | number;
  }

  /** One of several places spread from the starting point. */
  export type ISpread = IDisc | IRow | ISpan;

  /** Which of the places the anchor takes. */
  export interface IPlace {
    /**
     * Number of the place, from 0 to one below `count`. `"copy"`, in a repeated
     * part, is the place of its own copy among all of them, so a cord whose ends
     * climb two posts of different heights keeps its share of both.
     */
    index: number | "copy";

    /**
     * How many places there are; absent beside `"copy"`, which takes the number
     * of copies.
     *
     * @type uint32
     * @minimum 1
     */
    count?: number;
  }

  /**
   * A place along a straight line, as a repeat puts its copies: the fourth of six
   * strings over a nut is `{ index: 3, count: 6, course: { type: "line", along:
   * "z", align: "center", length: 0.052 } }`.
   */
  export interface IRow extends IPlace {
    /** The line. */
    course: IAutoMovieModelCourseLine;

    /**
     * Distance from one place to the next, metres, on a line without a `length`.
     *
     * @exclusiveMinimum 0
     */
    spacing?: number;
  }

  /**
   * A place on the straight line to another anchor, as a repeat puts its copies
   * along a `span`.
   */
  export interface ISpan extends IPlace {
    /** Where the line ends; its orientation is ignored. */
    to: IAutoMovieModelAnchor;

    /**
     * How the places share the line.
     *
     * @default "between"
     */
    space?: AutoMovieModelSpace;
  }

  /**
   * A place in a disc square to `+Y`, filled by Vogel's spiral, which sets
   * neighbours the golden angle apart and gives each an equal share of the disc.
   * The first lies nearest the middle.
   */
  export interface IDisc extends IPlace {
    /**
     * Radius of the disc, metres.
     *
     * @exclusiveMinimum 0
     */
    radius: number;
  }

  /** A shift or a turn by an unknown measure. */
  export type Move = ISlide | ITurn;

  /** A shift by an unknown measure. */
  export interface ISlide {
    /** Id of the unknown measure. */
    by: string;

    /**
     * The shift for a value of 1, so a direction of length 1 takes the measure in
     * metres, and a whole offset takes it as a factor.
     */
    slide: IAutoMovieVector3;
  }

  /** A turn by an unknown measure, in degrees. */
  export interface ITurn {
    /** Id of the unknown measure. */
    by: string;

    /**
     * The axis through the frame's origin, of any nonzero length. The turn is
     * counterclockwise seen from its tip.
     */
    turn: IAutoMovieVector3;
  }

  /** The turn that brings a part down to the floor. */
  export interface ITouch {
    /**
     * A frame whose `+X` is the axis; a positive turn is counterclockwise seen
     * from its tip.
     */
    about: IAutoMovieModelAnchor;

    /**
     * The farthest the model may turn, degrees: an animal that sits lies on its
     * hindquarters before a quarter turn.
     *
     * @exclusiveMinimum 0
     * @maximum 360
     * @default 360
     */
    most?: number;
  }

  /** Turns allowed about an axis, degrees, the greatest no less than the least. */
  export interface ITurns {
    /**
     * Least turn.
     *
     * @minimum -360
     * @maximum 360
     */
    min: number;

    /**
     * Greatest turn.
     *
     * @minimum -360
     * @maximum 360
     */
    max: number;
  }

  /** A turn that ends where a point of the frame first lies on a plane. */
  export interface IUntil {
    /**
     * The axis through the frame's origin, in the frame before the turn; any
     * nonzero length. The turn is counterclockwise seen from its tip.
     */
    about: IAutoMovieVector3;

    /** The point, metres in the frame, which turns with it. */
    point: IAutoMovieVector3;

    /** The plane through this anchor, square to its `+Y`. */
    plane: IAutoMovieModelAnchor;

    /**
     * Takes the smaller turn of either direction, as a rope end is tilted up or
     * down to the hand. Absent, the turn runs counterclockwise only.
     */
    shortest?: true;

    /**
     * The turns allowed, in place of `shortest`. The turn ends as near to the
     * plane as they bring the point, so a lead too short for the hand above it
     * rises as far as it may. Absent, a plane out of reach gives no place, and
     * what stands there is left out with a finding.
     */
    within?: ITurns;
  }

  /** A place along a part and around its section. */
  export type IStation = IShare | IEdge | ISection | IArc | ITravel;

  /**
   * A straight outer edge at the mid-depth of an extrusion.
   *
   * Use the authored ring before tessellation. The frame's +X follows the
   * edge in ring order and +Y is the outward normal for either winding.
   * A collapsed edge or an endpoint that denotes an arc is an error, and what is placed
   * by it is left out.
   */
  export interface IEdge {
    /**
     * Zero-based start vertex. The last edge ends at the first vertex.
     *
     * @type uint32
     */
    edge: number;
    /**
     * Fraction from the selected start vertex to the next vertex.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;
    angle?: never;
  }

  /** A place between the sections of a solid `loft`. */
  export interface ISection {
    /**
     * Number of the section from 0, with a fraction between two.
     *
     * @minimum 0
     */
    section: number;

    /**
     * Angle in degrees from the first section axis toward the second.
     *
     * When supplied, place the origin on the surface.
     */
    angle?: number;
    /** Oriented section axes in the part frame. Omit for an XZ section only. */
    axes?: readonly [first: IAutoMovieVector3, second: IAutoMovieVector3];
  }

  /** A place on an elliptic arc of a `path`. */
  export interface IArc {
    /**
     * Number of the arc among the path's arcs, from 0.
     *
     * @type uint32
     */
    arc: number;

    /** Angle on the arc in degrees, read as the arc's own `from` and `to`. */
    angle: number;
  }

  /** A place on the `course` of an extrusion. */
  export interface ITravel {
    /**
     * Distance along it from its start, metres.
     *
     * @minimum 0
     */
    distance: number;
  }

  /** A share of a part's length. */
  export interface IShare {
    edge?: never;
    /**
     * Share of the part's length from its first end or anchor to its second.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /**
     * Direction around the section in degrees, counterclockwise from its first
     * axis. Present, the origin lies on the surface; absent, on the spine with
     * `+Y` along the section's first axis. On an `oval` it is the angle of its
     * ellipse, `across * cos` along its X and `along * sin` along its Z. A
     * `strut`, `plate` or line takes none.
     */
    angle?: number;
  }

  /** Which limb of an extrusion, and the face its frame looks out of. */
  export interface ILimb {
    /**
     * The hole beside the limb, from 0 in the order of `holes`.
     *
     * @type uint32
     */
    hole: number;

    /** The side of the hole the limb lies on. */
    side: "x-min" | "x-max" | "y-min" | "y-max";

    /** The flat face the frame's `+Y` points out of. */
    face: "z-min" | "z-max";
  }

  /** A straight line from one point until it ends. */
  export interface ICast {
    /** Where the line starts. */
    from: IAutoMovieModelAnchor;

    /**
     * Its direction in the model's axes at rest, of any nonzero length, or the
     * place it runs through. Absent, the `+Y` of `from`.
     */
    toward?: IAutoMovieVector3 | IToward;

    /**
     * Where it ends: the first surface of the anchor's part that it enters, or
     * the last one it leaves, so that a line out of a hollow part ends on the
     * outside. It may also end at a plane or at a distance, or at whichever
     * of several planes and distances it reaches first ahead of its start, as a
     * rope hung from a height ends at its length or on the floor, whichever is
     * nearer. Such a list states no `behind`.
     *
     * @default "enter"
     */
    stop?: "enter" | "exit" | IPlane | IDistance | (IPlane | IDistance)[];
  }

  /** The end of a line at a plane. */
  export interface IPlane {
    /**
     * The plane through this anchor, square to its `+Y`: `{ part: null, offset: {
     * y: 0.4 } }` is a height of 0.4 m.
     */
    plane: IAutoMovieModelAnchor;

    /**
     * Takes the whole line, so that the plane may also lie behind its start.
     * Absent, such a plane gives no place, and what stands there is left out with
     * a finding.
     */
    behind?: true;
  }

  /** The end of a line at a distance from a point. */
  export interface IDistance {
    /**
     * Straight distance from `from`, metres. A line that starts farther away
     * ends where it first comes this near.
     *
     * @exclusiveMinimum 0
     */
    distance: number;

    /** The point it is measured from. */
    from: IAutoMovieModelAnchor;
  }

  /** The two directions that orient a contact frame. */
  export interface IFacing {
    /** The frame's `+Y`, out of the contact; any nonzero length. */
    out: IAutoMovieVector3;

    /**
     * The frame's `+X`, made square to `out`, as build123d's `Plane` takes
     * `x_dir` beside `z_dir`. Absent, X of the axes the directions are read in.
     * Directions that run parallel make no frame, so state it when `out` lies
     * along X.
     *
     * An axis name takes that axis of the part itself, which stays exact while
     * `out` is made square to it: a grip along a leaning strut faces up with `{
     * along: "y", out: { x: 0, y: 1, z: 0 } }` read in the model's axes. `{ to }`
     * takes the line from the frame's own origin to another anchor in the same
     * way, as a held rein points at the bit.
     */
    along?: IAutoMovieVector3 | "x" | "y" | "z" | IToward;
  }

  /**
   * The direction from a frame's origin, before its `reach`, or from a line's
   * start to another place.
   */
  export interface IToward {
    /** Where it points; only its origin counts. */
    to: IAutoMovieModelAnchor;
  }
}

import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A frame authored on a part: the edge, face or point a connection, joint, site
 * or line takes hold of.
 *
 * The frame starts at the part's local frame and applies, in this order, the
 * starting point (one field from `align` to `farthest`), `offset`, one of
 * `turn`, `facing` and `until`, and `reach`. A leg's place under a table's corner is `{ part:
 * "top", align: { x: "min", y: "min", z: "max" }, offset: { x: 0.05, z: -0.05 }
 * }`; the third of five spokes is `{ part: "hub", turn: { y: 144 }, reach: {
 * x: 0.03 } }`.
 *
 * Follows `joint_location` of build123d's `joints.py` (`RigidJoint`), with the
 * starting point of `to_align_offset` in its `geometry.py`.
 */
export interface IAutoMovieModelAnchor {
  /**
   * The part the frame is fixed to, or `null` for the model's own frame: `+Y`
   * up, `+Z` the front, the origin on the floor of a thing that stands on one. A
   * part inside an `assembly` part is named `<assembly>/<part>`, and the
   * assembly's own id names the nested model's frame. One cell of a part of
   * several is named as it is published, `<part>-<n>`; a `path`'s bar has `y`
   * from its first point to its second.
   */
  part: string | null;

  /**
   * A point of the part's local bounds, per axis. An axis left out keeps the
   * part's local origin. On a bar between two anchors, such as a `strut` or
   * `oval`, `y` runs from its first anchor to its second, without the round or
   * domed ends beyond them. `"center"` is midway between the bounds and
   * `"centroid"` the centre of the part's volume. On the model's own frame, the
   * bounds are the whole model's, which only a joint or site can ask for.
   */
  align?: Readonly<
    Partial<Record<"x" | "y" | "z", "min" | "center" | "centroid" | "max">>
  >;

  /**
   * A place along a long part: a share of a `sweep`, `bar`, `strut`, `oval` or
   * line, a section of a solid `loft`, an angle on an arc of a `path` or a
   * distance along a `track`. Its frame has `+X` along the part and `+Y` out of
   * the section.
   */
  station?: IAutoMovieModelAnchor.IStation;

  /**
   * The middle of a limb of an `extrusion`, between one of its holes and its
   * outline. Its frame has `+X` along the limb toward the greater coordinate and
   * `+Y` out of the stated face.
   */
  limb?: IAutoMovieModelAnchor.ILimb;

  /** A joint or site whose frame is the starting frame. */
  contact?: string;

  /**
   * Raises the model's own frame, so that a point of what hangs from this anchor
   * lies on the floor: a hip stands at the height that puts its leg's sole on the
   * ground. Takes `part: null`.
   */
  stands?: IAutoMovieModelAnchor.IStand;

  /**
   * The corner of the part that reaches the floor first when the model turns
   * about a stated axis. Its frame has `+X` along the axis and `+Y` down into the
   * floor at that moment.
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

  /** Shift from the starting point, metres along the starting frame's axes. */
  offset?: Readonly<Partial<IAutoMovieVector3>>;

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
   * The axes `offset`, `turn`, `facing` and `until` are read in: the part's own,
   * or the model's at rest. The part's when absent. The child's anchor of the
   * connection that places a part takes no `model`, since that connection
   * decides how the part lies.
   */
  axes?: "part" | "model";
}

/** Starting frames and orientations of an anchor. */
export namespace IAutoMovieModelAnchor {
  /** A point of a hanging part that stands on the floor. */
  export interface IStand {
    /** The part, which hangs from the anchor directly or through others. */
    part: string;

    /** The point of its local bounds, as an anchor's `align` names it. */
    align?: IAutoMovieModelAnchor["align"];
  }

  /** The turn that brings a part down to the floor. */
  export interface ITouch {
    /**
     * A frame whose `+X` is the axis; a positive turn is counterclockwise seen
     * from its tip.
     */
    about: IAutoMovieModelAnchor;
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
  }

  /** A place along a part and around its section. */
  export type IStation = IShare | ISection | IArc | ITravel;

  /** A place between the sections of a solid `loft`. */
  export interface ISection {
    /**
     * Number of the section from 0, with a fraction between two.
     *
     * @minimum 0
     */
    section: number;

    /**
     * Direction around the section in degrees, from the part's `+X` toward its
     * `+Z`. Present, the origin lies on the surface.
     */
    angle?: number;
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

  /** A place on a `track`. */
  export interface ITravel {
    /**
     * Distance along the path from its start, metres.
     *
     * @minimum 0
     */
    distance: number;
  }

  /** A share of a part's length. */
  export interface IShare {
    /**
     * Normalized chord-length coordinate along the spine, as
     * `IAutoMovieSweepPath` takes it: each spine point lies at its share of the
     * polygon's length (`compute_params_curve` of NURBS-Python's
     * `geomdl/fitting.py`). On a straight bar it is the share of the length from
     * its first anchor to its second.
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /**
     * Direction around the section in degrees, counterclockwise from its first
     * axis. Present, the origin lies on the surface; absent, on the spine with
     * `+Y` along the section's first axis. A straight bar takes none.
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
     * Its direction in the model's axes at rest, of any nonzero length. Absent,
     * the `+Y` of `from`.
     */
    toward?: IAutoMovieVector3;

    /**
     * Where it ends: the first surface of the anchor's part that it enters, or
     * the last one it leaves, so that a line out of a hollow part ends on the
     * outside. It may also end at a plane or at a distance.
     *
     * @default "enter"
     */
    stop?: "enter" | "exit" | IPlane | IDistance;
  }

  /** The end of a line at a plane. */
  export interface IPlane {
    /**
     * The plane through this anchor, square to its `+Y`: `{ part: null, offset: {
     * y: 0.4 } }` is a height of 0.4 m.
     */
    plane: IAutoMovieModelAnchor;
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
     * Directions that run parallel are refused, so state it when `out` lies
     * along X.
     *
     * An axis name takes that axis of the part itself, which stays exact while
     * `out` is made square to it: a grip along a leaning strut faces up with `{
     * along: "y", out: { x: 0, y: 1, z: 0 } }` read in the model's axes.
     */
    along?: IAutoMovieVector3 | "x" | "y" | "z";
  }
}

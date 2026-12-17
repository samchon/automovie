import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/**
 * A frame authored on a part: the edge, face or point a connection, joint, site
 * or line takes hold of.
 *
 * The frame starts at the part's local frame and applies, in this order, the
 * starting point (`align`, `station` or `contact`), `offset`, `turn` or
 * `facing`, and `reach`. A leg's place under a table's corner is `{ part:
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
   * part's local origin. On a `strut` or `rod`-like shape, `y` runs from its
   * first end to its second.
   */
  align?: Readonly<
    Partial<Record<"x" | "y" | "z", "min" | "center" | "max">>
  >;

  /**
   * A place on a `sweep` or `skin`. Its frame has `+X` along the spine and `+Y`
   * out of the section.
   */
  station?: IAutoMovieModelAnchor.IStation;

  /** A joint or site whose frame is the starting frame. */
  contact?: string;

  /** Shift from the starting point, metres along the starting frame's axes. */
  offset?: Readonly<Partial<IAutoMovieVector3>>;

  /**
   * Turn after the offset, degrees about X, then the turned Y, then the turned
   * Z, as build123d's `Rotation` orders them. Exclusive with `facing`.
   */
  turn?: Readonly<Partial<IAutoMovieVector3>>;

  /** Orientation stated by two directions instead of angles. */
  facing?: IAutoMovieModelAnchor.IFacing;

  /** Shift after the turn, metres along the turned axes. */
  reach?: Readonly<Partial<IAutoMovieVector3>>;

  /**
   * The axes `offset`, `turn` and `facing` are read in: the part's own, or the
   * model's at rest. The part's when absent. The child's anchor of the
   * connection that places a part takes no `model`, since that connection
   * decides how the part lies.
   */
  axes?: "part" | "model";
}

/** Starting frames and orientations of an anchor. */
export namespace IAutoMovieModelAnchor {
  /** A place along a swept shape and around its section. */
  export interface IStation {
    /**
     * Normalized chord-length coordinate along the spine, as
     * `IAutoMovieSweepPath` takes it: each spine point lies at its share of the
     * polygon's length (`compute_params_curve` of NURBS-Python's
     * `geomdl/fitting.py`).
     *
     * @minimum 0
     * @maximum 1
     */
    at: number;

    /**
     * Direction around the section in degrees, counterclockwise from its first
     * axis. Present, the origin lies on the surface; absent, on the spine with
     * `+Y` along the section's first axis.
     */
    angle?: number;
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

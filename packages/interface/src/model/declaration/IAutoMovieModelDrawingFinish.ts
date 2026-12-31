import type { IAutoMovieSweepSpine } from "../../geometry/sweep/IAutoMovieSweepSpine";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelScaleProfile } from "./IAutoMovieModelScaleProfile";
import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";

/**
 * A surface told in the cell of the part that it shows, so that one finish serves parts of
 * every size: a turned foot, a worked edge, a knurled knob.
 *
 * The cell is the box round the part's solid in the axes of the drawing. That of a round part
 * goes round its whole circle, also where an arc leaves a part of it. The compiler measures
 * the cell, so a finish states shares of it and never repeats the part's dimensions.
 */
export interface IAutoMovieModelDrawingFinish {
  /** Discriminator. */
  readonly type: "finish";

  /**
   * The length that measures count in beside their shares. When absent, that of the finish
   * around it, and metres without one.
   */
  readonly unit?: IAutoMovieModelDrawingFinish.Unit;

  /**
   * Closed bodies that show the part together. They may touch or run into each other.
   *
   * @minItems 1
   */
  readonly bodies: readonly IAutoMovieModelDrawingFinish.IBody[];
}

export namespace IAutoMovieModelDrawingFinish {
  export type Axis = "x" | "y" | "z";

  /** Radius across the cell or wall, height along its axis and optional flare. */
  export type IMeridianPoint = readonly [radius: Measure, height: Measure, flare?: number];

  /** A circular arc of a turned profile. It includes both ends. */
  export interface IMeridianArc {
    /** Centre in the same measures as a point on this meridian. */
    readonly center: readonly [radius: Measure, height: Measure];
    /** Radius in the finish unit, positive. */
    readonly radius: number;
    /** Degrees from increasing radius towards increasing height. */
    readonly from: number;
    /** Last angle, less than one turn away. A smaller angle reverses the arc. */
    readonly to: number;
    /** Number of edges. Absent, use the drawing tolerance. */
    readonly segments?: number;
    /** Optional flare for all points on this arc, as for a single wall point. */
    readonly flare?: number;
  }

  /**
   * Half the size of the cell along one axis or along its shortest one, or half the thickness
   * of the part's own wall where that is thinnest: of a tube, a dome, a loft of round sections
   * with `inner`, or an extrusion that states a `wall`. Any other part is all wall from its
   * axis Y out to the nearer side.
   */
  export type Unit = Axis | "shortest" | "wall";

  /**
   * A share of the cell, or such a share and a length that does not grow with it, counted in
   * the unit. `[1, -0.2]` in the unit `"shortest"` lies a fifth of the shortest half size
   * within the cell's side.
   *
   * Across a form and for the place of a body the share is one of the half size from the
   * middle, so -1 and 1 are the two sides. Along a form it is one of the whole length from
   * the lower end, 0, to the upper end, 1.
   */
  export type Measure = number | readonly [share: number, units: number];

  /** One form in a cell of its own within the cell of the part, or of the body around it. */
  export interface IBody {
    /**
     * Unitless condition for this body, including all its copies and
     * any nested finish. One draws it and zero omits it. Without a
     * condition the body is drawn. The physical part stays unchanged.
     *
     * @type uint32
     * @maximum 1
     */
    readonly enabled?: number;

    readonly form: IForm;

    /** Half sizes of its cell. As large as the cell around it along an axis that is not stated. */
    readonly size?: Readonly<Partial<Record<Axis, Measure>>>;

    /** The middle of its cell. The middle of the cell around it when absent. */
    readonly at?: Readonly<Partial<Record<Axis, Measure>>>;

    /** Turns it about its own middle as an anchor turns. */
    readonly turn?: IAutoMovieModelAnchor["turn"];

    /** Copies that differ from it by their place alone. */
    readonly repeat?: IRound | IRow;
  }

  /** Copies evenly round an axis through the middle of the cell around the body. */
  export interface IRound {
    readonly type: "round";

    /** Local Y when absent. */
    readonly axis?: Axis;

    /**
     * @type uint32
     * @minimum 1
     */
    readonly count: number;

    /** Degrees about the axis from the stated place to the first copy, as an anchor turns. Zero when absent. */
    readonly from?: number;
  }

  /** Copies one step apart in a straight row, which starts at the stated place. */
  export interface IRow {
    readonly type: "row";

    /**
     * @type uint32
     * @minimum 1
     */
    readonly count: number;

    /** From each copy to the next. */
    readonly step: Readonly<Partial<Record<Axis, Measure>>>;
  }

  /** A finish within a finish takes the cell of its body for its own. */
  export type IForm = ITurned | IDrawn | ISwept | IBlock | ICoil | IEdge | IRecessed | IAutoMovieModelDrawingFinish;

  /**
   * A sphere with round indentations, stretched to the cell's three axes.
   * Each face of a cube about the sphere carries a square grid. Radial
   * projection puts the centres and boundaries of its tiles on the sphere.
   */
  export interface IRecessed extends IBase {
    readonly type: "recessed";

    /**
     * Tiles along each side of a face, equally spaced in angle about the centre.
     *
     * @type uint32
     * @minimum 2
     */
    readonly divisions: number;

    /**
     * A profile from the lip to the middle. Width is a share of the radius
     * of the largest tangent disc inside the tile, projected onto the sphere.
     * Depth is measured radially in sphere radii. Width decreases from below
     * one to zero. Depth starts at zero and increases to less than one.
     *
     * @minItems 2
     */
    readonly profile: readonly (readonly [width: number, depth: number])[];

    /**
     * Tiles to indent. Absent for every tile. On the positive face the
     * column and row follow the next two axes cyclically. On the negative
     * face the column goes the other way. Both count from zero.
     *
     * @minItems 1
     */
    readonly places?: readonly IRecessPlace[];
  }

  /** One tile of a recessed sphere. */
  export interface IRecessPlace {
    readonly face: Axis | "-x" | "-y" | "-z";

    /** @type uint32 */
    readonly column: number;

    /** @type uint32 */
    readonly row: number;
  }

  /** What every single form states. */
  export interface IBase {
    /** The unit in the body's own cell. That of the finish, in the cell around it, when absent. */
    readonly unit?: Unit;
  }

  /**
   * A meridian turned about an axis of the cell. Its ends off the axis are closed by flat
   * discs. One that ends at its first point is a ring, open round the axis: it runs up its
   * outside and down its inside. The turned form is as oval as the cell across the axis.
   */
  export interface ITurned extends IBase {
    readonly type: "turned";

    /** Local Y when absent. */
    readonly axis?: Axis;

    /**
     * Radius across and height along the axis, from the lower end up. With `wall` a point may
     * also state how much of the way from the radii of the part's foot, 0, to those of its rim,
     * 1, the wall has come there, and the meridian is straight on both sides of it. Between two
     * points without one it bends as the wall does.
     *
     * @minItems 2
     */
    readonly meridian: readonly (IMeridianPoint | IMeridianArc)[];

    /**
     * Counts the share of a radius within the part's own wall at that height, from its bore, 0,
     * to its outside, 1, so that a flared vessel keeps its flare and a bowl its round. Read from
     * a tube, a dome, or a loft that goes up by round sections with `inner`, each as oval as it
     * is. A solid part has no bore, nor has a body that is turned or stands beside the axis: the
     * share there is one of its radius.
     */
    readonly wall?: true;

    /**
     * Part of the circle that it covers, closed by a flat face at each end. With `wall` that of
     * the part when absent, else the whole circle.
     */
    readonly arc?: IAutoMovieModelShapeTube.IArc;
  }

  /** Variation along the length of an elliptical section's half axis. */
  export interface IAxisScale extends IAutoMovieModelScaleProfile {
    /** First half axis for `u`, second for `v`. */
    readonly axis: "u" | "v";
  }

  /** Sections along an axis of the cell, closed at both ends. */
  export interface IDrawn extends IBase {
    readonly type: "drawn";

    /** The first axis of a section is the next one in the order X, Y, Z, X, and the second the one after it. */
    readonly axis: Axis;

    /**
     * From the lower end up.
     *
     * @minItems 2
     */
    readonly stations: readonly IStation[];

    /**
     * On elliptical sections, multiply one half axis by the scale at
     * each station's resolved share of the length. This multiplies the
     * station's own scale and leaves its centre in place. Omit to use
     * only the section and station dimensions.
     */
    readonly scale?: IAxisScale;

    /** Runs through the stations without a bend. Straight from one to the next when absent. */
    readonly smooth?: true;

    /** Straight hollows from one place along it to another, open where they reach an end. */
    readonly hollows?: readonly IHollow[];

    /**
     * Keeps the part's own bore open in a body that goes round it. A solid part has none, nor
     * has a body that is turned or stands beside the axis. Only for sections along Y.
     */
    readonly bored?: true;
  }

  /**
   * Sections carried along a line in the cell, closed at both ends, as a handle, a hoop or a
   * seam is. A share across the line counts as one unit, since a bent line has no side of the
   * cell to fill.
   */
  export interface ISwept extends IBase {
    readonly type: "swept";

    readonly spine: ILine | IArc;

    /**
     * From the beginning of the line to its end. The second axis of a section is square to the
     * line and to the first one.
     *
     * @minItems 1
     */
    readonly stations: readonly IStation[];
  }

  /** From point to point. */
  export interface ILine {
    readonly type: "line";

    /** @minItems 2 */
    readonly points: readonly (readonly [x: Measure, y: Measure, z: Measure])[];

    /** The axis of the cell that the first axis of the sections leans to at the beginning. */
    readonly first: Axis;

    /**
     * Radius of the turn at each point between two others, counted in the unit. Sharp when
     * absent. Of a turn that does not fit between its neighbours, what fits is drawn.
     *
     * @exclusiveMinimum 0
     */
    readonly bend?: number;

    /**
     * Runs as one curve through the points in place of straight lengths, in the stated
     * directions at its ends. Each one is the curve's own when absent.
     */
    readonly smooth?: IAutoMovieSweepSpine.IEndpointTangents;
  }

  /**
   * Part of an ellipse about an axis through the middle of the cell. The first axis of its
   * sections is that axis, and the second points away from the middle.
   */
  export interface IArc {
    readonly type: "arc";

    /** Local Y when absent. */
    readonly axis?: Axis;

    /** Degrees from the next axis in the order X, Y, Z, X toward the one after it. */
    readonly from: number;

    /** Greater than `from`, by at most a whole turn, which closes into a ring without ends. */
    readonly to: number;

    /** Half axes of the ellipse, along those two axes. As wide as the cell when absent. */
    readonly half?: readonly [first: Measure, second: Measure];
  }

  export interface IStation {
    readonly at: Measure;

    /** That of the station below when absent. */
    readonly section?: ISection;

    /** What the section is multiplied by, alike or along its two axes. One when absent. */
    readonly scale?: number | readonly [first: number, second: number];
  }

  export interface IHollow {
    readonly section: ISection;

    /** Omission cuts only the stated section. Copies share its axial ends. */
    readonly repeat?: IHollowRow;

    /** The lower end when absent. */
    readonly from?: Measure;

    /** The upper end when absent. */
    readonly to?: Measure;
  }

  /** Copies across one continuous section, starting at the stated hollow. */
  export interface IHollowRow {
    readonly type: "row";

    /**
     * Includes the first hollow.
     *
     * @type uint32
     * @minimum 1
     */
    readonly count: number;

    /** Displacement per copy along the two section axes, measured as for `centre`. */
    readonly step: readonly [first: Measure, second: Measure];
  }

  /** An outline across the axis. Two that follow each other are of the same type with equally many points. */
  export type ISection = IEllipse | IRectangle | IPolygon | IRibs;

  export interface IEllipse {
    readonly type: "ellipse";

    /** Half axes. As wide as the cell when absent. */
    readonly half?: readonly [first: Measure, second: Measure];

    readonly centre?: readonly [first: Measure, second: Measure];

    /**
     * Two is an ellipse, and a greater one comes nearer to a rectangle. Two when absent.
     *
     * @minimum 1
     * @maximum 20
     */
    readonly power?: number;
  }

  export interface IRectangle {
    readonly type: "rectangle";

    /** Half sides. As wide as the cell when absent. */
    readonly half?: readonly [first: Measure, second: Measure];

    readonly centre?: readonly [first: Measure, second: Measure];

    /**
     * A circular corner radius in the drawing unit, at most half the shorter side,
     * or two shares from 0 to 1 for an elliptical corner. Each share multiplies
     * the corresponding resolved half side before station scaling. Sharp when absent.
     *
     * @minimum 0
     */
    readonly round?: number | readonly [firstShare: number, secondShare: number];
  }

  /** Corners in their order round the outline, in either direction. */
  export interface IPolygon {
    readonly type: "polygon";

    /** @minItems 3 */
    readonly points: readonly (readonly [first: Measure, second: Measure])[];
  }

  /** Equal ribs, flutes or teeth round the axis. */
  export interface IRibs {
    readonly type: "ribs";

    /**
     * @type uint32
     * @minimum 1
     */
    readonly count: number;

    /**
     * One rib and the way to the next: turns as shares of the pitch from 0 to less than 1, and
     * the radius there, a share of the half size along the first axis.
     *
     * @minItems 1
     */
    readonly pitch: readonly (readonly [turn: number, radius: Measure])[];
  }

  /** The box of the cell with its twelve edges worked by one length. */
  export interface IBlock extends IBase {
    readonly type: "block";

    /**
     * Radius of the edges, or how far they are cut back, counted in the unit.
     *
     * @exclusiveMinimum 0
     */
    readonly edge: number;

    /** Cuts the edges flat. Round when absent. */
    readonly cut?: true;

    /**
     * Radius of the four edges along `axis`, counted in the unit. They are worked like the
     * others when absent.
     *
     * @minimum 0
     */
    readonly corner?: number;

    /** Local Y when absent. */
    readonly axis?: Axis;
  }

  /** A round wire wound about an axis, whose turns touch the sides and both ends of the cell. */
  export interface ICoil extends IBase {
    readonly type: "coil";

    /** Local Y when absent. */
    readonly axis?: Axis;

    /** @exclusiveMinimum 0 */
    readonly turns: number;

    /**
     * Radius of the wire, counted in the unit. When absent the turns lie on one another.
     *
     * @exclusiveMinimum 0
     */
    readonly wire?: number;
  }

  /**
   * The part's own outline and holes, with the edge between its two faces worked. Only for an
   * extrusion with a `depth`, as its whole part, in the place of the part.
   */
  export interface IEdge extends IBase {
    readonly type: "edge";

    /**
     * From the back to the front: the place along the depth and how far the outline stands in
     * there, counted in the unit. The holes keep their size.
     *
     * @minItems 2
     */
    readonly stations: readonly (readonly [at: Measure, inset: number])[];

    /**
     * Radius that its corners take, counted in the unit. As the outline has them when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly round?: number;
  }
}

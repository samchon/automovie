import type { IAutoMovieCompilerNode } from "../compiler";
import type { IAutoMovieVector2 } from "../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieCountedGroup } from "../model/declaration/IAutoMovieCountedGroup";
import type { IAutoMovieGarmentArithmetic } from "./IAutoMovieGarmentArithmetic";
import type { IAutoMovieGarmentFabric } from "./IAutoMovieGarmentFabric";
import type { IAutoMovieGarmentFinish } from "./IAutoMovieGarmentFinish";
import type { IAutoMovieGarmentFold } from "./IAutoMovieGarmentFold";
import type { IAutoMovieGarmentFunction } from "./IAutoMovieGarmentFunction";
import type { IAutoMovieGarmentLeast } from "./IAutoMovieGarmentLeast";
import type { IAutoMovieGarmentLeastBy } from "./IAutoMovieGarmentLeastBy";
import type { IAutoMovieGarmentLimit } from "./IAutoMovieGarmentLimit";
import type { IAutoMovieGarmentMost } from "./IAutoMovieGarmentMost";
import type { IAutoMovieGarmentNotch } from "./IAutoMovieGarmentNotch";
import type { IAutoMovieGarmentOverlay } from "./IAutoMovieGarmentOverlay";
import type { IAutoMovieGarmentProduct } from "./IAutoMovieGarmentProduct";
import type { IAutoMovieGarmentQuotient } from "./IAutoMovieGarmentQuotient";
import type { IAutoMovieGarmentSeam } from "./IAutoMovieGarmentSeam";
import type { IAutoMovieGarmentSectionHeight } from "./IAutoMovieGarmentSectionHeight";
import type { IAutoMovieGarmentSectionMeasure } from "./IAutoMovieGarmentSectionMeasure";
import type { IAutoMovieGarmentSite } from "./IAutoMovieGarmentSite";
import type { IAutoMovieGarmentSolid } from "./IAutoMovieGarmentSolid";
import type { IAutoMovieGarmentSpan } from "./IAutoMovieGarmentSpan";
import type { IAutoMovieGarmentSum } from "./IAutoMovieGarmentSum";
import type { IAutoMovieGarmentTangent } from "./IAutoMovieGarmentTangent";
import type { IAutoMovieGarmentTrigonometry } from "./IAutoMovieGarmentTrigonometry";
import type { IAutoMovieGarmentWearerAngle } from "./IAutoMovieGarmentWearerAngle";
import type { IAutoMovieGarmentWearerDistance } from "./IAutoMovieGarmentWearerDistance";
import type { IAutoMovieGarmentWearerJoint } from "./IAutoMovieGarmentWearerJoint";

/**
 * Everything a family states about one garment, as plain data in metres. The
 * garment compiler constructs the points, solves the stated lengths, samples
 * the curves, offsets the cut lines, sews the pieces and settles them on a
 * wearer.
 *
 * Draw each piece in its own chart, with local `+Y` up and the cloth to the
 * left of its stitch loop.
 */
export interface IAutoMovieGarmentDeclaration extends IAutoMovieCompilerNode {
  readonly type: "garment";
  /** Readable name, such as `trousers`. */
  readonly name: string;

  /**
   * Figures the compiler computes once, before it draws, each from numbers and
   * the figures before it, such as a run's length from the measurements and the
   * design's choices. A coordinate reads one by its share in `plus`.
   */
  readonly figures?: readonly IAutoMovieGarmentDeclaration.IFigure[];

  /** Figures the compiler solves for, each in one step of `solve`. */
  readonly unknowns?: readonly IAutoMovieGarmentDeclaration.IUnknown[];

  /**
   * Fittings in order. An unknown of a later step keeps its starting value
   * until then, and every stated length must hold at the end.
   */
  readonly solve?: readonly IAutoMovieGarmentDeclaration.IFitting[];

  /** The flat pieces, in output order. */
  readonly pieces: readonly IAutoMovieGarmentDeclaration.IPiece[];

  /** Indexed pieces, seams and additions to existing charts, expanded before cutting. */
  readonly groups?: readonly IAutoMovieGarmentDeclaration.IGroup[];

  /** Seams between runs, named by piece and run. */
  readonly seams: readonly IAutoMovieGarmentSeam[];

  /** Pieces sewn onto the face of another, such as patch pockets and belt loops. */
  readonly overlays?: readonly IAutoMovieGarmentOverlay[];

  /** Lines at which the cloth rests folded. Absent: every piece rests flat. */
  readonly folds?: readonly IAutoMovieGarmentFold[];

  /** Buttons and zipper teeth that join after sewing. */
  readonly closures?: readonly IAutoMovieGarmentDeclaration.IClosure[];

  /** Turned edges of openings and overlays. An edge that none names is cut. */
  readonly finishes?: readonly IAutoMovieGarmentFinish[];

  /** Openings that a body part must pass. */
  readonly passages?: readonly IAutoMovieGarmentDeclaration.IPassage[];

  /** Openings a support bears. */
  readonly holds?: readonly IAutoMovieGarmentDeclaration.IHold[];

  /** Places that hands and objects touch. Absent: the garment names none. */
  readonly sites?: readonly IAutoMovieGarmentSite[];

  /** Solid parts at its sites, such as buttons and buckles. Absent: it is cloth alone. */
  readonly solids?: readonly IAutoMovieGarmentSolid[];

  /** Admitted ranges of the family's figures. */
  readonly limits?: readonly IAutoMovieGarmentLimit[];

  /**
   * Areal density of the cloth in kg/m², or `null` for pieces that are cut and
   * never sewn.
   */
  readonly density: number | null;

  /**
   * What was measured of the cloth, for a garment that hangs or lies without a wearer.
   * Its weight is `density`. Absent, a plain woven cloth of that density is assumed, and
   * a warning tells it.
   */
  readonly fabric?: Omit<IAutoMovieGarmentFabric, "density">;

  /**
   * Largest distance between neighbouring vertices along the sewn outlines.
   * Edges inside a piece are as long, and beside its outline they reach up to
   * 1.87 times as far. Absent keeps only the vertices that the outlines and
   * seams need.
   *
   * @exclusiveMinimum 0
   */
  readonly spacing?: number;
}
export namespace IAutoMovieGarmentDeclaration {
  /** One sequence of contributions to the garment. */
  export type IGroup = IAutoMovieCountedGroup<IGroupBody>;

  /** A named edge used for joining charts before cutting the garment. */
  export interface IPort {
    /** Directed intervals in sewing order. */
    readonly spans: readonly IAutoMovieGarmentSpan[];

    /** Whole run names for length constraints. */
    readonly runs: readonly IRunName[];
  }

  /**
   * Chart declarations contributed together at one index. In a coordinate's
   * `plus` map, a coefficient such as `"{i}"` or `"-{i}"` reads the index
   * or its negative. Other names retain their meaning as figure references.
   */
  export interface IGroupBody
    extends Partial<Pick<
      IAutoMovieGarmentDeclaration,
      "figures" | "pieces" | "seams" | "closures" | "sites" | "solids"
    >> {
    /** Inner sequences that can refer to this index. */
    readonly groups?: readonly IGroup[];

    /** Named edges available to callers when they expand a chart for assembly. */
    readonly ports?: Readonly<Record<string, IPort>>;

    /** Constructions appended in chart order by piece id. */
    readonly points?: Readonly<Record<string, readonly Construction[]>>;

    /** Stitch runs appended in loop order by piece id. */
    readonly runs?: Readonly<Record<string, readonly IRun[]>>;

    /** Opening by piece id and run id. A null entry closes a previously open run. */
    readonly openings?: Readonly<Record<string, Readonly<Record<string, string | null>>>>;
  }

  /**
   * A condition on a figure: the element is present only while the figure is
   * positive, or with `positive: false` only while it is not.
   */
  export interface IPresence {
    readonly figure: string;
    readonly positive: boolean;
  }

  /** A figure computed from numbers and earlier figures. */
  export interface IFigure {
    /** @minLength 1 */
    readonly id: string;

    readonly value: IAutoMovieGarmentDeclaration.Formula;
  }

  /**
   * Resolve earlier figures and the requested wearer's landmarks in the
   * same surface frame. Report missing inputs and invalid results at their
   * operand paths in declaration order. A missing joint reports `reference`
   * at `joint` or at `from` then `to`, below the figure's value and its
   * enclosing layer's garment when dressed. Invalid projections report
   * `range` at the formula. Omit only dependent cut entries.
   */
  export type Formula =
    | number
    | string
    | IAutoMovieGarmentSectionHeight
    | IAutoMovieGarmentSectionMeasure
    | IAutoMovieGarmentWearerJoint
    | IAutoMovieGarmentWearerDistance
    | IAutoMovieGarmentWearerAngle
    | IAutoMovieGarmentArithmetic
    | IAutoMovieGarmentFunction
    | IAutoMovieGarmentTrigonometry
    | IAutoMovieGarmentSum
    | IAutoMovieGarmentProduct
    | IAutoMovieGarmentQuotient
    | IAutoMovieGarmentLeast
    | IAutoMovieGarmentMost
    | IAutoMovieGarmentLeastBy
    | IAutoMovieGarmentTangent;

  /** A number, or the name of a figure. */
  export type Amount = number | string;

  /**
   * A figure, or a figure plus shares of the named unknowns and figures and of
   * distances and directions of points of the same piece.
   */
  export type Coordinate =
    | number
    | {
        readonly at: number;
        readonly plus?: Readonly<Record<string, Amount>>;
        readonly of?: readonly (IMeasure | IHeading)[];
      };

  /** A multiple of how far or which way one point lies from another. */
  export interface IMeasure {
    /**
     * `x` and `y` are signed, from `from` to `to`. `angle` is that direction in
     * degrees counterclockwise from `+X`, above -180 and at most 180.
     */
    readonly measure: "x" | "y" | "distance" | "angle";

    readonly from: Point;

    readonly to: Point;

    readonly times: Amount;
  }

  /**
   * A multiple of the direction in which a curve goes on at one of its points, from its start
   * to its end and in degrees as an `angle` of `IMeasure`.
   */
  export interface IHeading {
    readonly measure: "heading";

    /** Name of a `cross` or `along` point of the piece. */
    readonly at: string;

    readonly times: Amount;
  }

  /** A point of a piece's chart,stated or named among the piece's `points`. */
  export type Point = IPoint | string;

  export interface IPoint {
    readonly x: Coordinate;
    readonly y: Coordinate;
  }

  /**
   * What bends a curve between its ends: the control point of a quadratic Bezier, both
   * control points of a cubic one, or the point halfway along a cubic one whose ends
   * leave in the same direction.
   */
  export type Bend = Point | readonly [Point, Point] | { readonly middle: Point };

  /** A Bezier curve between two points. */
  export interface ICurve {
    readonly from: Point;
    readonly bend: Bend;
    readonly to: Point;
  }

  /**
   * A named point and how it is found. Directions are in degrees,
   * counterclockwise from `+X`.
   */
  export type Construction =
    | IConstruction.IPoint
    | IConstruction.IShift
    | IConstruction.IToward
    | IConstruction.IRotate
    | IConstruction.IMeet
    | IConstruction.IClamp
    | IConstruction.ITangent
    | IConstruction.ICross
    | IConstruction.IAlong;
  export namespace IConstruction {
    /** A stated place. */
    export interface IPoint extends IBase<"point"> {
      readonly x: Coordinate;
      readonly y: Coordinate;
    }

    /** A length away in a direction. */
    export interface IShift extends IBase<"shift"> {
      readonly from: Point;
      readonly degrees: Coordinate;
      readonly length: Coordinate;
    }

    /** On the line toward another point. Give one of `fraction` and `length`. */
    export interface IToward extends IBase<"toward"> {
      readonly from: Point;
      readonly to: Point;

      /** Share of the distance between both points. */
      readonly fraction?: Coordinate;

      /** Distance from `from`. */
      readonly length?: Coordinate;
    }

    /** A point turned about another. */
    export interface IRotate extends IBase<"rotate"> {
      readonly point: Point;
      readonly about: Point;
      readonly degrees: Coordinate;
    }

    /** Where two endless lines meet. */
    export interface IMeet extends IBase<"meet"> {
      readonly a: readonly [Point, Point];
      readonly b: readonly [Point, Point];
    }

    /**
     * A point moved onto a level only where it lies beyond it. Its other
     * coordinate stays. Give `minimum`, `maximum` or both.
     */
    export interface IClamp extends IBase<"clamp"> {
      readonly point: Point;
      readonly axis: "x" | "y";
      readonly minimum?: Coordinate;
      readonly maximum?: Coordinate;
    }

    /**
     * The control point of a quadratic Bezier that leaves `from` or reaches `to`
     * along a stated tangent direction, intersecting the two rays when both are
     * given. Give `start`, `end` or both.
     */
    export interface ITangent extends IBase<"tangent"> {
      readonly from: Point;
      readonly to: Point;

      /** Direction at `from`. */
      readonly start?: Coordinate;

      /** Direction at `to`. */
      readonly end?: Coordinate;

      /**
       * Where the search starts, as shares of the chord along it and to its left.
       * One direction alone leaves a line of answers, and the search ends near
       * its start. Defaults to the chord's middle.
       */
      readonly guess?: readonly [number, number];
    }

    /** The one place where a curve has the given `x` or `y`. Give one of them. */
    export interface ICross extends IBase<"cross"> {
      readonly curve: ICurve;
      readonly x?: Coordinate;
      readonly y?: Coordinate;
    }

    /** A place on a curve by arc length. Give one of `fraction` and `length`. */
    export interface IAlong extends IBase<"along"> {
      readonly curve: ICurve;

      /** Share of the curve's length from its start, from 0 to 1. */
      readonly fraction?: Coordinate;

      /** Arc length from the curve's start, at most the curve's length. */
      readonly length?: Coordinate;
    }

    interface IBase<Type extends string> {
      readonly type: Type;

      /** @minLength 1 */
      readonly id: string;

      /** Find the point only under this condition. */
      readonly when?: IPresence;
    }
  }

  /** A length in metres or an angle in degrees that the compiler solves. */
  export interface IUnknown {
    /** @minLength 1 */
    readonly id: string;

    /** Starting value. Defaults to zero. */
    readonly from?: Amount;

    /** The solution must be greater than this. Defaults to zero. */
    readonly above?: Amount;

    /** The solution must be smaller than this. */
    readonly below: Amount;
  }

  /** Unknowns solved together, so that the stated lengths hold. */
  export interface IFitting {
    /**
     * Fit only under this condition. An unknown that no fitting takes up then keeps its
     * starting value.
     */
    readonly when?: IPresence;

    /** @minItems 1 */
    readonly unknowns: readonly string[];

    /** @minItems 1 */
    readonly lengths: readonly ILength[];

    /**
     * Move the one unknown only while every length is too long or every one is
     * too short, and stop where the nearest one fits. The others are left to
     * later steps.
     */
    readonly first?: true;
  }

  /** One flat piece of cloth. */
  export interface IPiece {
    /** @minLength 1 */
    readonly id: string;

    /** Nonzero warp direction in the piece's chart. */
    readonly grain: IAutoMovieVector2;

    /** Named points, each found from the ones before it. */
    readonly points?: readonly Construction[];

    /**
     * The stitch loop, counterclockwise. Each run starts where the previous one
     * ends, and the last run ends at the first one's start.
     *
     * @minItems 2
     */
    readonly runs: readonly IRun[];

    /**
     * Cut the whole piece as its image in the chart's `Y` axis. Its runs then go
     * the other way and keep their names and notches.
     */
    readonly mirror?: boolean;

    /** Wedges cut out and sewn closed. The worn garment has none of their cloth. */
    readonly darts?: readonly IDart[];

    /** Darts inside the piece, pointed at both ends, such as one at the waist of a dress. */
    readonly innerDarts?: readonly IInnerDart[];

    /** Openings inside the piece, such as the mouth of a pocket, a buttonhole or a thumb hole. */
    readonly openings?: readonly IOpening[];

    /**
     * The garment's `spacing` for this piece, such as a finer one for a collar that has
     * to roll over within a few centimetres. A seam takes the finest of the pieces it joins.
     * Defaults to the garment's.
     *
     * @exclusiveMinimum 0
     */
    readonly spacing?: number;

    /**
     * Cloths that the piece is made of, joined to each other all over: a collar, a cuff
     * or a button stand of two cloths with an interlining between them has three. It is
     * as many times as heavy and as hard to stretch, and by the square of it as hard to
     * bend. Absent: one.
     *
     * @minimum 1
     */
    readonly plies?: number;

    /**
     * The cloth that this piece is cut from, such as a rib at a cuff, a mesh beside a knit or a
     * leather patch. Its `density` weighs the piece in place of the garment's. Absent: the cloth
     * of the garment.
     */
    readonly fabric?: IAutoMovieGarmentFabric;

    /** Where the flat piece stands before it is sewn. Required to wear the cut. */
    readonly placement?: IPlacement;
  }

  /**
   * One named stretch of a stitch loop, from its start to the next run's. It is
   * straight without `through`, `bend` and `along`, which exclude each other.
   */
  export interface IRun {
    /** @minLength 1 */
    readonly id: string;

    /** Sew the run into its loop only under this condition. */
    readonly when?: IPresence;

    readonly from: Point;

    /**
     * Places that the run passes between its ends. It has a corner at each and is
     * straight between them. With `segments` it has none, and runs along neither
     * axis beyond the two places that it is between.
     */
    readonly through?: readonly Point[];

    /** What bends the run between its ends. */
    readonly bend?: Bend;

    /**
     * Follow the part of this curve between the run's ends. Each end is the
     * curve's own end or a `cross` or `along` point of the same curve.
     */
    readonly along?: ICurve;

    /**
     * Equal steps of a run without corners, in the curve's own parameter, and
     * between each two places of `through`. Defaults to one for a straight run.
     * Required for a curve.
     *
     * @type uint32
     * @minimum 1
     */
    readonly segments?: number;

    /**
     * Outward distance from the stitch line to the cut line.
     *
     * @minimum 0
     */
    readonly allowance: number;

    /**
     * Name of the opening this run bounds. Absent requires a seam.
     *
     * @minLength 1
     */
    readonly opening?: string;

    /** Marks by arc length from the start, before any mirror. */
    readonly notches?: readonly IAutoMovieGarmentNotch[];
  }

  /**
   * One side of a dart between its two ends. It is straight without `through`
   * and `bend`, which exclude each other.
   */
  export interface ILeg {
    /** Places that the leg passes between its ends, as those of a run. */
    readonly through?: readonly Point[];

    /** What bends the leg between its ends. */
    readonly bend?: Bend;

    /**
     * Equal steps of a leg without corners, as those of a run. Required with
     * `bend`.
     *
     * @type uint32
     * @minimum 1
     */
    readonly segments?: number;
  }

  /**
   * A wedge cut out of one run and sewn closed. State the tip by `depth`, which
   * stands it square to the mouth, or by `tip`.
   */
  export interface IDart {
    readonly run: string;

    /** Fold the dart only under this condition. */
    readonly when?: IPresence;

    /** Arc length from an end of the run to the middle of the mouth. */
    readonly at: Coordinate;

    /** The end of the run, before any mirror. Defaults to `start`. */
    readonly from?: "start" | "end";

    /** Positive arc length taken up between the legs. */
    readonly intake: Coordinate;

    /** Positive distance from the run to the tip, into the piece. */
    readonly depth?: Coordinate;

    /** The tip itself, before any mirror. */
    readonly tip?: Point;

    /**
     * The leg from the mouth's first end along the run and the leg from its
     * second end, both to the tip, before any mirror. Defaults to straight legs.
     */
    readonly legs?: readonly [ILeg, ILeg];

    /**
     * Signed excess of the first leg over the second in metres. Defaults to
     * zero. `spread` takes whatever excess either leg has. It is spread evenly
     * along them.
     */
    readonly ease?: number | "spread";
  }

  /** Cloth cut out between two legs that meet at both ends, and sewn closed. */
  export interface IInnerDart {
    /** @minLength 1 */
    readonly id: string;

    /** Cut the dart only under this condition. */
    readonly when?: IPresence;

    /** The first tip, before any mirror. */
    readonly from: Point;

    /** The second tip, before any mirror. */
    readonly to: Point;

    /** The two sides, both from the first tip to the second. */
    readonly legs: readonly [ILeg, ILeg];

    /** Signed excess of the first leg over the second, as on a dart of a run. */
    readonly ease?: number | "spread";
  }

  /**
   * An opening inside a piece, between two lips that meet at both ends. The cloth between
   * them is cut away, so a slit is a narrow one.
   *
   * One that meets the outline, a dart or another opening is left out, with what hangs on
   * it. The rest is cut, and a warning tells it.
   */
  export interface IOpening {
    /** @minLength 1 */
    readonly id: string;

    /** Cut the opening only under this condition. */
    readonly when?: IPresence;

    /** The end from which both lips are drawn, before any mirror. */
    readonly from: Point;

    /** The other end, before any mirror. */
    readonly to: Point;

    /** The two lips, both drawn from the first end to the second. */
    readonly legs: readonly [ILip, ILip];
  }

  /**
   * One edge of an opening inside a piece. A seam or an overlay names it as it names a run,
   * and so does a site. Like a run it has its cloth to the left, whichever way it is drawn.
   */
  export interface ILip extends ILeg {
    /**
     * Unique among the runs and lips of the piece.
     *
     * @minLength 1
     */
    readonly id: string;

    /**
     * Distance from the stitch line to the cut line, into the opening.
     *
     * @minimum 0
     */
    readonly allowance: number;

    /**
     * Name of the opening this lip bounds, as on a run. Absent requires a seam or an overlay,
     * such as the one from which the bag of a pocket hangs.
     *
     * @minLength 1
     */
    readonly opening?: string;
  }

  /**
   * Placement of a flat piece relative to the centre of the held opening, `+X`
   * toward the wearer's left, `+Y` up and `+Z` forward. Place front pieces
   * before the body and back pieces behind it, clear of each other and of the
   * body. Each piece's outer side is the side from which its loop runs
   * counterclockwise.
   */
  export interface IPlacement {
    /**
     * Point of the chart that lands on `translation`, before any mirror.
     * Defaults to the chart's origin.
     */
    readonly pivot?: Point;

    /**
     * The pivot's place in the garment's frame. Each component reads the
     * unknowns, the figures and this piece's points.
     */
    readonly translation: {
      readonly x: Coordinate;
      readonly y: Coordinate;
      readonly z: Coordinate;
    };

    /**
     * Turn about the pivot in degrees, by `y` about the garment's `Y` axis
     * first, then by `x` about its `X` axis and then by `z` about its `Z` axis.
     * A negative `x` brings what hangs below the pivot forward. Without a turn
     * the outer side faces `+Z`.
     */
    readonly turn?: { readonly x?: Coordinate; readonly y?: Coordinate; readonly z?: Coordinate };

    /**
     * The part of the wearer that the piece goes round, by its name in `IAutoMovieGarmentWearer.rings`.
     *
     * The flat piece tells where it lies there. The side of the part on which its plane stands is
     * the side that it covers, its height is its level along the part, and its place across is how far round it
     * begins. So a front stands before a trunk, a half of a sleeve beside its arm, and a blanket above a horse. Pieces round
     * one part come together at their seams, and the part need not be of a person. Seams between two parts are drawn
     * together as those of flat pieces are. A piece that lies across the part, such as the crown of a cap, and
     * one without this name start flat.
     *
     * @minLength 1
     */
    readonly around?: string;

    /**
     * Read `translation` and `turn` in the frame of the part named by `around`, however the part
     * lies: from the beginning of its line, `+Y` along the line, `+Z` to where the part looks and `+X`
     * to the side that completes them. So the stall of a glove, a gaiter or a boot of a horse
     * states no direction of the limb. Defaults to the garment's frame.
     */
    readonly within?: true;

    /**
     * Cloths of this garment that lie between the wrapped piece and the body.
     * Where two pieces of one layer cover the same place, the one stated first lies outside.
     * Defaults to zero.
     *
     * @type uint32
     */
    readonly layer?: number;
  }

  /** Two places that meet at one button or zipper tooth. */
  export interface IClosure {
    readonly id: string;
    readonly left: IClosureSite;
    readonly right: IClosureSite;
  }

  /** A place on a piece that keeps a vertex of the cloth. */
  export interface IClosureSite {
    readonly panel: string;

    /** Before any mirror. It reads the piece's own points, the figures and the unknowns. */
    readonly point: Point;
  }

  export interface IRunName {
    readonly piece: string;
    readonly run: string;

    /** Count the run only under this condition. */
    readonly when?: IPresence;
  }

  /**
   * Runs that have a stated arc length together. A run counts as sampled,
   * without the mouths of its darts.
   */
  export interface ILength {
    /** @minItems 1 */
    readonly runs: readonly IRunName[];

    /** Their length, or runs to match. */
    readonly equals:
      | Amount
      | {
          /** @minItems 1 */
          readonly runs: readonly IRunName[];

          /** Ease added to them. Defaults to zero. */
          readonly plus?: Amount;
        };
  }

  /** The finished widths of some pieces together, without dart cloth. */
  export interface IWidth {
    /**
     * Each piece with the point whose height it is measured at, between its
     * lowest and highest points.
     *
     * @minItems 1
     */
    readonly across: readonly { readonly piece: string; readonly point: Point }[];
  }

  /** Required length of a finished rim and an optional check of its clear opening. */
  export interface IPassage {
    readonly opening: string;

    /**
     * Minimum circumference in metres at the allowed extension.
     * Length alone gives no verdict on passage of a shape.
     *
     * @exclusiveMinimum 0
     */
    readonly girth: number;

    /**
     * How far the opening's finished edge opens when it is pulled on. Absent:
     * the section must pass the opening as it was cut.
     */
    readonly stretch?: IStretch;

    /** Omit to check only the rim length. A missing measurement leaves fit undecided. */
    readonly fit?: IPassageFit;
  }

  /** Full spans in metres in the plane of passage, with fixed orientation. */
  export interface IPassageShape {
    /**
     * Side to side.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Front to back.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;
  }

  /**
   * Check translation through a rectangular opening in the section frame.
   * The cut remains available on a span violation (`contact`) or missing
   * measurement (`undecided`). This checks one section in one state.
   */
  export interface IPassageFit {
    /**
     * Section on the wearer of the dressing, even when another supplies
     * the draft measurements. Omit to use only the stated shape.
     *
     * @minLength 1
     */
    readonly section?: string;

    /**
     * Bare spans to admit. When a section is also named, both must fit.
     * Without either, the section to check is unknown.
     */
    readonly shape?: IPassageShape;

    /**
     * Intervening dressing layer ids, innermost first. Each contributes
     * one full thickness of its support fabric at its minimum clearance
     * or immediately outside the preceding layer. Empty for bare passage.
     *
     * @uniqueItems true
     */
    readonly layers: readonly string[];

    /**
     * All shut closure ids of this cut at measurement. Empty means open.
     * A dressing with another state needs its own measurement.
     *
     * @uniqueItems true
     */
    readonly fastened: readonly string[];

    /**
     * Clear rectangle measured at the stated extension and closure state.
     * Omit when only the length of the rim is known.
     */
    readonly aperture?: IPassageShape;
  }

  /** Measured extension of a finished edge, such as ribbed knit or elastic. */
  export interface IStretch {
    /**
     * Added length as a share of the relaxed length, from which the edge
     * recovers.
     *
     * @exclusiveMinimum 0
     */
    readonly share: number;

    /** The publication or test, with the force that it applied. */
    readonly source: string;
  }

  /** An opening held at its level on the support. */
  export interface IHold {
    readonly opening: string;

    /**
     * The part of the wearer along whose line the opening is held, by its name in
     * `IAutoMovieGarmentWearer.rings`, such as the cuff of a glove on a hand that lies level.
     * Its level is then counted from the beginning of that line. Absent: the opening is held at a height.
     *
     * @minLength 1
     */
    readonly around?: string;

    /**
     * Height of the opening above the support's point in metres, such as a
     * waistband worn below the waist, below zero. With `around` the distance along that part's
     * line from its beginning. It may read the figures and the unknowns. Absent: zero.
     */
    readonly level?: Coordinate;

    /**
     * Depth of the cloth held with the opening, such as a cut-on waistband.
     * Absent holds only the rim.
     *
     * @minimum 0
     */
    readonly depth?: number;
  }
}

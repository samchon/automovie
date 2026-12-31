import type { IAutoMovieConstructionLoft } from "../../construction";
import type { AutoMovieVector2Tuple } from "../../geometry/primitive/AutoMovieVector2Tuple";
import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieSweep } from "../../geometry/sweep/IAutoMovieSweep";
import type { IAutoMovieMeshGeometry } from "../IAutoMovieMeshGeometry";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelDrawingFinish } from "./IAutoMovieModelDrawingFinish";
import type { IAutoMovieModelDrawingTruncate } from "./IAutoMovieModelDrawingTruncate";
import type { IAutoMovieModelEllipticArc } from "./IAutoMovieModelEllipticArc";
import type { IAutoMovieModelScaleProfile } from "./IAutoMovieModelScaleProfile";
import type { IAutoMovieModelShapeLoft } from "./IAutoMovieModelShapeLoft";
import type { IAutoMovieModelShapeTube } from "./IAutoMovieModelShapeTube";

/**
 * Replace the visible surface of a rigid part, or of one selected piece, in its local frame.
 *
 * The placement, material, joint, contact sites, mass and collision shapes
 * come from the original part. An unavailable or ambiguous target, a deforming
 * mesh or an invalid surface leaves the original drawing with a finding.
 */
export interface IAutoMovieModelDrawing {
  /**
   * Without a feature, any form but a cut is the surface of the whole part in the part's
   * own frame, however many cells the part has. Where the cells move or break away from each
   * other, every cell takes a finish in its own size, and any other form needs a feature.
   */
  readonly part: string | IAutoMovieModelAnchor.IPart;

  /** Without a selector a repeated part uses this drawing on every copy. */
  readonly copy?: "first" | "last";

  /**
   * Dimensions in metres along each piece's axes, or a finish in shares of the part.
   * Construction rims close in their section planes.
   */
  readonly form: IAutoMovieModelDrawing.IForm | IAutoMovieModelDrawingFinish;
}

export namespace IAutoMovieModelDrawing {
  export type IForm =
    | ILoft
    | ISweep
    | IRevolve
    | IBevel
    | IPadded
    | ITube
    | IGroup
    | IAutoMovieModelDrawingTruncate
    | IAutoMovieMeshGeometry;

  /**
   * Several closed bodies that show one part together, such as the rails, panels and
   * hinges of a leaf. They may touch or run into each other.
   */
  export interface IGroup {
    readonly type: "group";
    /** @minItems 1 */
    readonly bodies: readonly IBody[];
  }

  /**
   * One form of a group. Its place takes `offset`, `turn` and `reach` as an anchor does:
   * a bolt of a flange turns about the axis and then reaches out to its circle.
   */
  export interface IBody extends Pick<
    IAutoMovieModelAnchor,
    "offset" | "turn" | "reach"
  > {
    readonly form: Exclude<IForm, IAutoMovieModelDrawingTruncate>;
  }

  /** A construction loft with optional curves between drawing sections. */
  export interface ILoft extends Omit<IAutoMovieConstructionLoft, "loops"> {
    loops: ILoop[];
  }

  /** The sections of one drawn surface, in increasing station order. */
  export interface ILoop extends Omit<IAutoMovieConstructionLoft.ILoop, "sections"> {
    sections: ISection[];

    /**
     * Select and order sections and their corresponding knots before
     * adding curves. Knot keys require explicit knots without arcs.
     * Without keys the stated order applies.
     */
    readonly order?: IAutoMovieModelShapeLoft.IOrder;
  }

  /** A knot at a stated end of an elliptic arc. */
  export type IEndpoint = Pick<IAutoMovieConstructionLoft.IKnot, "mark" | "corner">;

  /**
   * An arc in section metres, with x along u and y along v. Its samples are
   * smooth knots except at a stated corner. A whole ellipse stands alone
   * and has only a start. Neighbouring arcs share a common endpoint once.
   */
  export interface ISectionArc extends IAutoMovieModelEllipticArc {
    readonly start?: IEndpoint;
    readonly end?: IEndpoint;
  }

  /** A section of a drawn loft. */
  export interface ISection extends Omit<IAutoMovieConstructionLoft.ISection, "outline"> {
    /** Knots and arcs in order round the section. */
    outline: (IAutoMovieConstructionLoft.IKnot | ISectionArc)[];


    /**
     * Add sections between this one and the next. Their outlines must
     * have equal knot counts, with matching corners and marks in order.
     * Omit on the last section. Absent, draw through the stated sections.
     */
    readonly curve?: ICurve;
  }

  /**
   * Divide the interval into equal steps of a parameter `t` from 0 to 1.
   * The station and each pair of corresponding knots follow the curve.
   */
  export type ICurve = {
    /**
     * Number of steps.
     *
     * @type uint32
     * @minimum 2
     */
    readonly segments: number;
  } & (
    | {
        /**
         * Offset of the midpoint in section metres along `u` and `v`.
         * At station fraction `t`, add `4t(1-t)` times this offset to
         * the linear interpolation of each knot.
         */
        readonly bow: Readonly<AutoMovieVector2Tuple>;
        readonly quarter?: never;
      }
    | {
        /**
         * Quarter ellipse tangent to the station axis at the named end.
         * For angle `90t` degrees, the fractions along the station axis
         * and between knots are `(sin, 1-cos)` at `start` and
         * `(1-cos, sin)` at `end`.
         */
        readonly quarter: "start" | "end";
        readonly bow?: never;
      }
  );

  /** Carry the profile along its spine and close both ends. */
  export interface ISweep {
    readonly type: "sweep";
    readonly sweep: IAutoMovieSweep;
  }

  /**
   * Turn a meridian about local Y, closing off-axis ends with flat discs. One that
   * ends at its first point is the wall of a hollow ring, such as a cup or a tyre.
   */
  export interface IRevolve {
    readonly type: "revolve";
    /**
     * Radius x and height y in metres, from bottom to top. A ring runs up its outside
     * and down its inside. An elliptic arc contributes its points in that
     * same plane. Count a shared endpoint once. A single full ellipse
     * closes on itself. The expanded profile needs at least two points.
     *
     * @minItems 1
     */
    readonly profile: readonly (IAutoMovieVector2 | IAutoMovieModelEllipticArc | IRadialSpan)[];

    /** Join the last expanded point to the first to close the meridian. */
    readonly closed?: true;

    /**
     * Part of the circle it covers, closed by a flat face at each end, as a fender, a hood
     * or a vault is; the whole circle when absent.
     */
    readonly arc?: IAutoMovieModelShapeTube.IArc;
  }

  /**
   * A length of meridian with a linearly tapered radius multiplied by
   * the sampled scale. Insert points at the two cuts and at every sample
   * strictly between them, in order. Interpolate the scale at both cuts.
   */
  export interface IRadialSpan extends IAutoMovieModelScaleProfile {
    /** Increasing unitless positions of the cuts within the sample range. */
    readonly span: readonly [from: number, to: number];

    /**
     * Height in metres from the lower cut at local Y zero to the upper
     * cut. Height varies linearly with position between the cuts.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;

    /**
     * Nonnegative radii in metres at the cuts before scaling. Interpolate
     * these in local height before applying each point's scale.
     */
    readonly radii: readonly [lower: number, upper: number];
  }

  /**
   * A block centred at the origin with independently rounded ends and sides.
   * The full dimensions include the crown.
   */
  export interface IPadded {
    readonly type: "padded";

    /**
     * Full size along X, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly width: number;

    /**
     * Full size along Y, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly height: number;

    /**
     * Full size along Z, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;

    /** Axis from the lower to the upper end. Defaults to Y. */
    readonly along?: "x" | "y" | "z";

    /**
     * Radius at both ends, metres. Its diameter must be less than each
     * transverse size and the axial length below the crown.
     *
     * @minimum 0
     */
    readonly round: number;

    /**
     * Radius of the four lengthwise edges, metres. Its diameter must be less
     * than both transverse sizes. Defaults to `round`.
     *
     * @minimum 0
     */
    readonly corner?: number;

    /**
     * Rise of the centre of the positive end above its rim, metres.
     * Omit or use zero for a flat end.
     *
     * @minimum 0
     */
    readonly crown?: number;
  }

  /** A circular section carried along straight runs and tangent bends. */
  export interface ITube {
    readonly type: "tube";

    /** Centre of the first end in the drawing's local frame, metres. */
    readonly start: IAutoMovieVector3;

    /**
     * Runs in travel order. Consecutive runs may continue straight but
     * cannot reverse direction.
     *
     * @minItems 1
     */
    readonly runs: readonly IRun[];

    /**
     * Radius of the circular section, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /**
     * Distance from each turn to the tangency point on either run, metres.
     * The two trims must fit in each run and the bend's centreline radius
     * must exceed `radius`. Omit or use zero for sharp turns.
     *
     * @minimum 0
     */
    readonly setback?: number;
  }

  /** A straight run measured before either end is trimmed for a bend. */
  export interface IRun {
    /** Unit direction in the drawing's local axes. */
    readonly toward: IAutoMovieVector3;

    /**
     * Length, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly length: number;
  }

  /** Box centred at the origin with each edge cut back equally on both faces. */
  export interface IBevel {
    readonly type: "bevel";
    /** Full size along X in metres. */
    readonly width: number;
    /** Full size along Y in metres. */
    readonly height: number;
    /** Full size along Z in metres. */
    readonly depth: number;
    /**
     * Cut in metres, less than half the shortest side.
     *
     * @exclusiveMinimum 0
     */
    readonly inset: number;
  }
}

import type { IAutoMovieVector2 } from "../../geometry/primitive/IAutoMovieVector2";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";

/** One authored 2D outline or path segment carrying a stable identity key. */
export type IAutoMovieKeyedSegment =
  | IAutoMovieKeyedSegment.ILine
  | IAutoMovieKeyedSegment.IArc
  | IAutoMovieKeyedSegment.ILaw;

export namespace IAutoMovieKeyedSegment {
  /** One straight segment in a keyed 2D chain. */
  export interface ILine {
    readonly type: "line";

    /** Authored identifier unique within its chain. */
    readonly key: string;

    /** End corner of this segment in metres. */
    readonly to: IAutoMovieVector2;

    /** Optional rounding radius at the corner leaving this segment, metres. */
    readonly round?: number;
  }

  /** One circular or elliptic arc segment in a keyed 2D chain. */
  export interface IArc {
    readonly type: "arc";

    /** Authored identifier unique within its chain. */
    readonly key: string;

    /** Ellipse centre in metres. */
    readonly center: IAutoMovieVector2;

    /** Positive semi-axes along X and Y in metres. */
    readonly radii: IAutoMovieVector2;

    /** Start angle in degrees counterclockwise from +X. */
    readonly from: number;

    /** End angle in degrees counterclockwise from +X. */
    readonly to: number;

    /** Optional positive subdivision count along the arc. */
    readonly segments?: number;

    /** Optional rounding radius at the corner leaving this segment, metres. */
    readonly round?: number;
  }

  /** One parametric curve segment governed by a smooth law of a single parameter. */
  export interface ILaw {
    readonly type: "law";

    /** Authored identifier unique within its chain. */
    readonly key: string;

    /** Parameter variable name read by `x` and `y`. */
    readonly parameter: string;

    /** Start parameter value. */
    readonly from: number;

    /** End parameter value. */
    readonly to: number;

    /** X coordinate formula over `parameter`. */
    readonly x: IAutoMovieModelDeclaration.IExpression<string>;

    /** Y coordinate formula over `parameter`. */
    readonly y: IAutoMovieModelDeclaration.IExpression<string>;

    /** Angle unit for trigonometric functions inside the law; radians when absent. */
    readonly angleUnit?: "rad" | "deg";

    /** Optional positive subdivision count along the law. */
    readonly segments?: number;

    /** Optional rounding radius at the corner leaving this segment, metres. */
    readonly round?: number;
  }
}

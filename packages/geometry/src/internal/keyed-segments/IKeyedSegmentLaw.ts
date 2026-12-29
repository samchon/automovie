import type { IAutoMovieModelDeclaration } from "@automovie/interface";

/** One parametric curve segment governed by a smooth law of a single parameter. */
export interface IKeyedSegmentLaw {
  readonly type: "law";
  /** Authored identifier unique within the chain. */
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

import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDistance,
  IAutoMovieModelSolve,
} from "@automovie/interface";

import { declareMeasureAcos } from "../../internal/primitives/measure/declareMeasureAcos";
import { declareMeasureAsin } from "../../internal/primitives/measure/declareMeasureAsin";
import { declareMeasureAtan } from "../../internal/primitives/measure/declareMeasureAtan";
import { declareMeasureCbrt } from "../../internal/primitives/measure/declareMeasureCbrt";
import { declareMeasureCos } from "../../internal/primitives/measure/declareMeasureCos";
import { declareMeasureDifference } from "../../internal/primitives/measure/declareMeasureDifference";
import { declareMeasureDistance } from "../../internal/primitives/measure/declareMeasureDistance";
import { declareMeasureExp } from "../../internal/primitives/measure/declareMeasureExp";
import { declareMeasureFloor } from "../../internal/primitives/measure/declareMeasureFloor";
import { declareMeasureGreatest } from "../../internal/primitives/measure/declareMeasureGreatest";
import { declareMeasureGt } from "../../internal/primitives/measure/declareMeasureGt";
import { declareMeasureLeast } from "../../internal/primitives/measure/declareMeasureLeast";
import { declareMeasureLn } from "../../internal/primitives/measure/declareMeasureLn";
import { declareMeasureOrdered } from "../../internal/primitives/measure/declareMeasureOrdered";
import { declareMeasurePower } from "../../internal/primitives/measure/declareMeasurePower";
import { declareMeasureProduct } from "../../internal/primitives/measure/declareMeasureProduct";
import { declareMeasureQuantity } from "../../internal/primitives/measure/declareMeasureQuantity";
import { declareMeasureRatio } from "../../internal/primitives/measure/declareMeasureRatio";
import { declareMeasureSin } from "../../internal/primitives/measure/declareMeasureSin";
import { declareMeasureSolve } from "../../internal/primitives/measure/declareMeasureSolve";
import { declareMeasureSqrt } from "../../internal/primitives/measure/declareMeasureSqrt";
import { declareMeasureSum } from "../../internal/primitives/measure/declareMeasureSum";
import { declareMeasureTan } from "../../internal/primitives/measure/declareMeasureTan";
import { declareMeasureTriangle } from "../../internal/primitives/measure/declareMeasureTriangle";

/** Named expressions and geometric measures over a draw, kept unevaluated for the compiler. */
export namespace AutoMovieArchetypeMeasure {
  type Expression<Dimension extends string> = IAutoMovieModelDeclaration.IExpression<Dimension>;
  type Arithmetic<Dimension extends string> = IAutoMovieModelDeclaration.IArithmetic<Dimension>;
  type FunctionExpression<Dimension extends string> = IAutoMovieModelDeclaration.IFunction<Dimension>;

  /** The named dimension of a quantity in the local draw. */
  export function quantity<Dimension extends string = never>(
    dimension: Dimension,
  ): IAutoMovieModelDeclaration.IQuantity<Dimension> {
    return declareMeasureQuantity(dimension);
  }

  /** Add two or more terms from left to right. */
  export function sum<Dimension extends string = never>(
    terms: readonly [Expression<Dimension>, Expression<Dimension>, ...Expression<Dimension>[]],
  ): Arithmetic<Dimension> {
    return declareMeasureSum(terms);
  }

  /** Take the second measurement from the first. */
  export function difference<Dimension extends string = never>(
    from: Expression<Dimension>,
    away: Expression<Dimension>,
  ): Arithmetic<Dimension> {
    return declareMeasureDifference(from, away);
  }

  /** Multiply two or more factors from left to right. */
  export function product<Dimension extends string = never>(
    factors: readonly [Expression<Dimension>, Expression<Dimension>, ...Expression<Dimension>[]],
  ): Arithmetic<Dimension> {
    return declareMeasureProduct(factors);
  }

  /**
   * Divide the part by the whole.
   *
   * A literal operand takes the other operand's unit, so a numeric share keeps the
   * measured unit and a numeric divisor keeps a ratio dimensionless.
   */
  export function ratio<Dimension extends string = never>(
    part: Expression<Dimension>,
    whole: Expression<Dimension>,
  ): Arithmetic<Dimension> {
    return declareMeasureRatio(part, whole);
  }

  /** Raise the base to the stated exponent. */
  export function power<Dimension extends string = never>(
    base: Expression<Dimension>,
    exponent: Expression<Dimension>,
  ): Arithmetic<Dimension> {
    return declareMeasurePower(base, exponent);
  }

  /** The least of two or more measurements. */
  export function least<Dimension extends string = never>(
    values: readonly [Expression<Dimension>, Expression<Dimension>, ...Expression<Dimension>[]],
  ): Arithmetic<Dimension> {
    return declareMeasureLeast(values);
  }

  /** The greatest of two or more measurements. */
  export function greatest<Dimension extends string = never>(
    values: readonly [Expression<Dimension>, Expression<Dimension>, ...Expression<Dimension>[]],
  ): Arithmetic<Dimension> {
    return declareMeasureGreatest(values);
  }

  /** One when the left is strictly greater than the right, zero otherwise. */
  export function gt<Dimension extends string = never>(
    left: Expression<Dimension>,
    right: Expression<Dimension>,
  ): Arithmetic<Dimension> {
    return declareMeasureGt(left, right);
  }

  /** The square root, dividing the unit exponents by two. */
  export function sqrt<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureSqrt(of);
  }

  /** The cube root, dividing the unit exponents by three. */
  export function cbrt<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureCbrt(of);
  }

  /** The exponential of a unitless quantity. */
  export function exp<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureExp(of);
  }

  /** The natural logarithm of a unitless quantity. */
  export function ln<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureLn(of);
  }

  /** The greatest whole number no larger than the input. */
  export function floor<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureFloor(of);
  }

  /** The sine of an angle in degrees. */
  export function sin<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureSin(of);
  }

  /** The cosine of an angle in degrees. */
  export function cos<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureCos(of);
  }

  /** The tangent of an angle in degrees. */
  export function tan<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureTan(of);
  }

  /** The angle in degrees whose sine is the ratio. */
  export function asin<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureAsin(of);
  }

  /** The angle in degrees whose cosine is the ratio. */
  export function acos<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureAcos(of);
  }

  /** The angle in degrees whose tangent is the ratio. */
  export function atan<Dimension extends string = never>(
    of: Expression<Dimension>,
  ): FunctionExpression<Dimension> {
    return declareMeasureAtan(of);
  }

  /** Select one value by the ascending rank of its key. */
  export function ordered<Dimension extends string = never>(
    input: Omit<IAutoMovieModelDeclaration.IOrdered<Dimension>, "function">,
  ): IAutoMovieModelDeclaration.IOrdered<Dimension> {
    return declareMeasureOrdered(input);
  }

  /** A right-triangle side or angle relation. */
  export function triangle<Dimension extends string = never>(
    input: IAutoMovieModelDeclaration.ITriangle<Dimension>,
  ): IAutoMovieModelDeclaration.ITriangle<Dimension> {
    return declareMeasureTriangle(input);
  }

  /** The Euclidean length of two or three perpendicular offsets. */
  export function distance<Dimension extends string = never>(
    offsets: IAutoMovieModelDistance<Dimension>["offsets"],
  ): IAutoMovieModelDistance<Dimension> {
    return declareMeasureDistance(offsets);
  }

  /** The open size at which a measured expression reaches a stated value. */
  export function solve<Dimension extends string = never>(
    input: Omit<IAutoMovieModelSolve<Dimension>, "type">,
  ): IAutoMovieModelSolve<Dimension> {
    return declareMeasureSolve(input);
  }
}

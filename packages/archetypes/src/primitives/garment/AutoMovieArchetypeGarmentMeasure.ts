import type {
  IAutoMovieGarmentArithmetic,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFunction,
  IAutoMovieGarmentLeast,
  IAutoMovieGarmentLeastBy,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentMost,
  IAutoMovieGarmentProduct,
  IAutoMovieGarmentQuotient,
  IAutoMovieGarmentSectionHeight,
  IAutoMovieGarmentSectionMeasure,
  IAutoMovieGarmentSum,
  IAutoMovieGarmentTangent,
  IAutoMovieGarmentTrigonometry,
  IAutoMovieGarmentWearerAngle,
  IAutoMovieGarmentWearerDistance,
  IAutoMovieGarmentWearerJoint,
} from "@automovie/interface";

import { declareAcos } from "../../internal/primitives/garment-measure/declareAcos";
import { declareAsin } from "../../internal/primitives/garment-measure/declareAsin";
import { declareAtan } from "../../internal/primitives/garment-measure/declareAtan";
import { declareCbrt } from "../../internal/primitives/garment-measure/declareCbrt";
import { declareConstruction } from "../../internal/primitives/garment-measure/declareConstruction";
import { declareCos } from "../../internal/primitives/garment-measure/declareCos";
import { declareCurve } from "../../internal/primitives/garment-measure/declareCurve";
import { declareDifference } from "../../internal/primitives/garment-measure/declareDifference";
import { declareExp } from "../../internal/primitives/garment-measure/declareExp";
import { declareFigure } from "../../internal/primitives/garment-measure/declareFigure";
import { declareFitting } from "../../internal/primitives/garment-measure/declareFitting";
import { declareFloor } from "../../internal/primitives/garment-measure/declareFloor";
import { declareFormula } from "../../internal/primitives/garment-measure/declareFormula";
import { declareLandmark } from "../../internal/primitives/garment-measure/declareLandmark";
import { declareLeast } from "../../internal/primitives/garment-measure/declareLeast";
import { declareLeastBy } from "../../internal/primitives/garment-measure/declareLeastBy";
import { declareLimit } from "../../internal/primitives/garment-measure/declareLimit";
import { declareLn } from "../../internal/primitives/garment-measure/declareLn";
import { declareMost } from "../../internal/primitives/garment-measure/declareMost";
import { declarePoint } from "../../internal/primitives/garment-measure/declarePoint";
import { declarePower } from "../../internal/primitives/garment-measure/declarePower";
import { declareProduct } from "../../internal/primitives/garment-measure/declareProduct";
import { declareQuarter } from "../../internal/primitives/garment-measure/declareQuarter";
import { declareQuotient } from "../../internal/primitives/garment-measure/declareQuotient";
import { declareSection } from "../../internal/primitives/garment-measure/declareSection";
import { declareSectionHeight } from "../../internal/primitives/garment-measure/declareSectionHeight";
import { declareSin } from "../../internal/primitives/garment-measure/declareSin";
import { declareSqrt } from "../../internal/primitives/garment-measure/declareSqrt";
import { declareSum } from "../../internal/primitives/garment-measure/declareSum";
import { declareTan } from "../../internal/primitives/garment-measure/declareTan";
import { declareUnknown } from "../../internal/primitives/garment-measure/declareUnknown";
import { declareWearerAngle } from "../../internal/primitives/garment-measure/declareWearerAngle";
import { declareWearerDistance } from "../../internal/primitives/garment-measure/declareWearerDistance";
import { declareWearerJoint } from "../../internal/primitives/garment-measure/declareWearerJoint";

/**
 * Symbolic garment figures, body measurements, landmarks, unknowns and flat-chart
 * construction data in metres and degrees.
 */
export namespace AutoMovieArchetypeGarmentMeasure {
  /** One of the four measured quarters of a section. */
  export type Arc = "frontLeft" | "frontRight" | "backLeft" | "backRight";

  /** A surface coordinate axis. */
  export type Axis = "x" | "y" | "z";

  /** A symbolic garment formula or one of its literal or figure operands. */
  export type Formula = IAutoMovieGarmentDeclaration.Formula;

  /** A number or the name of a figure. */
  export type Amount = IAutoMovieGarmentDeclaration.Amount;

  /** A flat-chart coordinate value. */
  export type Coordinate = IAutoMovieGarmentDeclaration.Coordinate;

  /** A named or inline flat-chart point. */
  export type Point = IAutoMovieGarmentDeclaration.Point;

  /** A point's two coordinates in metres. */
  export type IPoint = IAutoMovieGarmentDeclaration.IPoint;

  /** What bends a curve between its endpoints. */
  export type Bend = IAutoMovieGarmentDeclaration.Bend;

  /** A Bezier curve between two points. */
  export type Curve = IAutoMovieGarmentDeclaration.ICurve;

  /** One named construction of a flat-chart point. */
  export type Construction = IAutoMovieGarmentDeclaration.Construction;

  /** A named landmark formula of the wearer's surface frame. */
  export type Landmark =
    | IAutoMovieGarmentWearerJoint
    | IAutoMovieGarmentWearerDistance
    | IAutoMovieGarmentWearerAngle;

  /** One computed or authored figure of a garment. */
  export type Figure = IAutoMovieGarmentDeclaration.IFigure;

  /** One value the compiler solves from stated lengths. */
  export type Unknown = IAutoMovieGarmentDeclaration.IUnknown;

  /** One length-fitting step over unknowns. */
  export type Fitting = IAutoMovieGarmentDeclaration.IFitting;

  /** One run length or run-matching length in a fitting. */
  export type Length = IAutoMovieGarmentDeclaration.ILength;

  /** Whole run names for a length constraint. */
  export type RunName = IAutoMovieGarmentDeclaration.IRunName;

  /** One admitted range of a garment figure. */
  export type Limit = IAutoMovieGarmentLimit;

  /** One conditional figure presence test. */
  export type Presence = IAutoMovieGarmentDeclaration.IPresence;

  /** One arithmetic formula on figures. */
  export type Arithmetic = IAutoMovieGarmentArithmetic;

  /** One unary mathematical function on a figure. */
  export type Unary = IAutoMovieGarmentFunction;

  /** One angle projection in degrees. */
  export type Trigonometry = IAutoMovieGarmentTrigonometry;

  /** One tangent of an authored angle in degrees. */
  export type Tangent = IAutoMovieGarmentTangent;

  /** One sum of figures. */
  export type Sum = IAutoMovieGarmentSum;

  /** One product of figures. */
  export type Product = IAutoMovieGarmentProduct;

  /** One quotient of figures. */
  export type Quotient = IAutoMovieGarmentQuotient;

  /** The least compatible figure. */
  export type Least = IAutoMovieGarmentLeast;

  /** The greatest compatible figure. */
  export type Most = IAutoMovieGarmentMost;

  /** A figure selected by its least key. */
  export type LeastBy = IAutoMovieGarmentLeastBy;

  /** The vertical coordinate of a named section centre. */
  export type SectionHeight = IAutoMovieGarmentSectionHeight;

  /** One measured arc of a named wearer section. */
  export type SectionMeasure = IAutoMovieGarmentSectionMeasure;

  /** One measured coordinate of a wearer joint centre. */
  export type WearerJoint = IAutoMovieGarmentWearerJoint;

  /** The distance between two wearer joint centres. */
  export type WearerDistance = IAutoMovieGarmentWearerDistance;

  /** The signed slope between two wearer joint centres in degrees. */
  export type WearerAngle = IAutoMovieGarmentWearerAngle;

  /** State one computed figure from earlier figures and the wearer. */
  export function figure(id: string, value: Formula): Figure {
    return declareFigure(id, value);
  }

  /** Sum the four measured quarters of a named section. */
  export function section(section: string): Sum {
    return declareSection(section);
  }

  /** Read one measured quarter of a named section. */
  export function quarter(section: string, arc: Arc): SectionMeasure {
    return declareQuarter(section, arc);
  }

  /** Read the vertical coordinate of a named section centre. */
  export function sectionHeight(section: string): SectionHeight {
    return declareSectionHeight(section);
  }

  /** Keep one authored wearer landmark formula unchanged. */
  export function landmark<Value extends Landmark>(input: Value): Value {
    return declareLandmark(input);
  }

  /** Read one coordinate of a named wearer joint centre. */
  export function wearerJoint(joint: string, axis: Axis): WearerJoint {
    return declareWearerJoint(joint, axis);
  }

  /** Read the distance between two named wearer joint centres. */
  export function wearerDistance(from: string, to: string): WearerDistance {
    return declareWearerDistance(from, to);
  }

  /** Read the signed slope between two named wearer joint centres. */
  export function wearerAngle(
    from: string,
    to: string,
    run: Axis,
    rise: Axis,
  ): WearerAngle {
    return declareWearerAngle(from, to, run, rise);
  }

  /** State one unknown that the compiler solves. */
  export function unknown(input: Unknown): Unknown {
    return declareUnknown(input);
  }

  /** State one step of length fittings over unknowns. */
  export function fitting(input: Fitting): Fitting {
    return declareFitting(input);
  }

  /** State one admitted range of a figure. */
  export function limit(input: Limit): Limit {
    return declareLimit(input);
  }

  /** Keep one authored formula unchanged. */
  export function formula<Value extends Formula>(input: Value): Value {
    return declareFormula(input);
  }

  /** State one flat-chart point in metres. */
  export function point(x: Coordinate, y: Coordinate): IPoint {
    return declarePoint(x, y);
  }

  /** State one Bezier curve between two points. */
  export function curve(from: Point, bend: Bend, to: Point): Curve {
    return declareCurve(from, bend, to);
  }

  /** State one named flat-chart point construction. */
  export function construction<Value extends Construction>(input: Value): Value {
    return declareConstruction(input);
  }

  /** Sum figures in written order. */
  export function sum(values: readonly Formula[]): Sum {
    return declareSum(values);
  }

  /** Subtract the right figure from the left in their common unit. */
  export function difference(left: Formula, right: Formula): Arithmetic {
    return declareDifference(left, right);
  }

  /** Multiply figures in written order. */
  export function product(values: readonly Formula[]): Product {
    return declareProduct(values);
  }

  /** Divide the numerator by a nonzero denominator. */
  export function quotient(numerator: Formula, denominator: Formula): Quotient {
    return declareQuotient(numerator, denominator);
  }

  /** Raise the left figure to a dimensionless exponent on the right. */
  export function power(left: Formula, right: Formula): Arithmetic {
    return declarePower(left, right);
  }

  /** Select the least compatible figure. */
  export function least(values: readonly Formula[]): Least {
    return declareLeast(values);
  }

  /** Select the greatest compatible figure. */
  export function most(values: readonly Formula[]): Most {
    return declareMost(values);
  }

  /** Select a value by its least key. */
  export function leastBy(values: readonly IAutoMovieGarmentLeastBy.ICandidate[]): LeastBy {
    return declareLeastBy(values);
  }

  /** Read the tangent of an angle in degrees. */
  export function tan(degrees: Formula): Tangent {
    return declareTan(degrees);
  }

  /** Read the sine of an angle in degrees. */
  export function sin(degrees: Formula): Trigonometry {
    return declareSin(degrees);
  }

  /** Read the cosine of an angle in degrees. */
  export function cos(degrees: Formula): Trigonometry {
    return declareCos(degrees);
  }

  /** Read the inverse sine in degrees. */
  export function asin(of: Formula): Unary {
    return declareAsin(of);
  }

  /** Read the inverse cosine in degrees. */
  export function acos(of: Formula): Unary {
    return declareAcos(of);
  }

  /** Read the inverse tangent in degrees. */
  export function atan(of: Formula): Unary {
    return declareAtan(of);
  }

  /** Read the square root divided by unit exponents. */
  export function sqrt(of: Formula): Unary {
    return declareSqrt(of);
  }

  /** Read the cube root divided by unit exponents. */
  export function cbrt(of: Formula): Unary {
    return declareCbrt(of);
  }

  /** Read the natural logarithm of a plain number. */
  export function ln(of: Formula): Unary {
    return declareLn(of);
  }

  /** Read the exponential of a plain number. */
  export function exp(of: Formula): Unary {
    return declareExp(of);
  }

  /** Round a plain number down to an integer. */
  export function floor(of: Formula): Unary {
    return declareFloor(of);
  }
}

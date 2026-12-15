import type { IAutoMovieCubicOval64 } from "@automovie/interface";

import { CUBIC_OVAL_ROUNDING } from "../../internal/cubic-oval/CUBIC_OVAL_ROUNDING";
import { measureCubicOvalPerimeter } from "../../internal/cubic-oval/measureCubicOvalPerimeter";
import { measureCubicOvalPerimeterBySimpson } from "../../internal/cubic-oval/measureCubicOvalPerimeterBySimpson";
import { solveCubicOvalAxesBySimpson } from "../../internal/cubic-oval/solveCubicOvalAxesBySimpson";
import { solveCubicOvalDiameter } from "../../internal/cubic-oval/solveCubicOvalDiameter";
import { solveCubicOvalDiameterBySimpson } from "../../internal/cubic-oval/solveCubicOvalDiameterBySimpson";

/**
 * Four-quarter affine cubic-oval sizing in consistent caller units. The
 * quarter-circle handle ratio is 4/3*tan(pi/8); independent anatomical
 * admissibility remains with consumers.
 */
export namespace AutoMovieCoreCubicOval64 {
  /** Symmetric quarter-circle cubic handle/radius ratio. */
  export const rounding: number = CUBIC_OVAL_ROUNDING;

  /**
   * Approximate the perimeter of the affine cubic oval with eight-point
   * Gauss-Legendre quadrature. Negative diameters reject.
   */
  export function perimeter(diameterU: number, diameterV: number): number {
    return measureCubicOvalPerimeter(diameterU, diameterV);
  }

  /**
   * Resolve the other diameter with 64 bisections while preserving the supplied
   * fixed diameter; no aspect bound is imposed here.
   */
  export function otherDiameter(
    circumference: number,
    fixedDiameter: number,
  ): number {
    return solveCubicOvalDiameter(circumference, fixedDiameter);
  }

  /**
   * Approximate the four-quarter cubic perimeter by composite Simpson
   * quadrature with the retained sqrt(2) handle formula. Positive millimetre
   * diameters and an even interval count of at least two are required; default
   * count is 256 per quarter.
   */
  export function perimeterBySimpson(
    breadth: number,
    depth: number,
    intervals: number = 256,
  ): number {
    return measureCubicOvalPerimeterBySimpson(breadth, depth, intervals);
  }

  /**
   * Resolve breadthMm/depthMm at a fixed positive breadth/depth ratio using the
   * same Simpson perimeter. Girth and returned diameters are positive finite
   * millimetre values; breadthOverDepth is a positive finite dimensionless
   * ratio. An unrepresentable positive result throws RangeError.
   */
  export function axesBySimpson(
    girthMm: number,
    breadthOverDepth: number = 1,
  ): IAutoMovieCubicOval64.IAxesBySimpsonResult {
    return solveCubicOvalAxesBySimpson(girthMm, breadthOverDepth);
  }

  /**
   * Resolve the second diameter from circumference and a fixed first diameter
   * using Simpson quadrature. Inputs are finite millimetre lengths with
   * circumference greater than twice the positive fixed diameter; at most 64
   * bisections stop when the bracket cannot refine in binary64.
   */
  export function otherDiameterBySimpson(
    girthMm: number,
    breadthMm: number,
  ): number {
    return solveCubicOvalDiameterBySimpson(girthMm, breadthMm);
  }
}


import * as implementation from "../../internal/conic/engineConicFieldJet";
import type { IAutoMovieConicFieldJet } from "./IAutoMovieConicFieldJet";

/**
 * Scalar source partials for the shared numeric and differentiated conic
 * algebra.
 *
 * The two coordinates are source parameters s and p, never a native curve
 * clock. Entries are derivatives rather than Taylor coefficients. Geometry
 * owners admit inputs and outputs; these operations propagate IEEE nonfinite
 * arithmetic.
 */
export namespace AutoMovieGeometryConicFieldJet {
  /**
   * Ordinary scalar specialization; its arithmetic has the existing Math
   * semantics.
   */
  export const NUMBER = implementation.NUMBER;

  /** Source-partial specialization; each arithmetic result is a fresh tuple. */
  export const AD = implementation.AD;

  /**
   * Lift a regular station scalar [value,ds,dss] while p is a declared
   * constant.
   */
  export function fromStation(
    input: readonly [number, number, number],
  ): IAutoMovieConicFieldJet.IJet {
    return implementation.fromStation(input);
  }
}

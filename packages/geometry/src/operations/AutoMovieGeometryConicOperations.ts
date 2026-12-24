import { AD as internalAD } from "../internal/conic/engineConicFieldJet/AD";
import { CHAIN_RAY_HIT as internalCHAIN_RAY_HIT } from "../internal/conic/engineViewChain/CHAIN_RAY_HIT";
import type { ICompiledChainSection as internalICompiledChainSection } from "../internal/conic/engineViewChain/ICompiledChainSection";
import { locateCompiledArc as internalLocateCompiledArc } from "../internal/conic/engineViewChain/locateCompiledArc";
import { of as internalOf } from "../internal/conic/engineViewChain/of";
import { solveCompiledArcRay as internalSolveCompiledArcRay } from "../internal/conic/engineViewChain/solveCompiledArcRay";
import { radiusValue as internalRadiusValue } from "../internal/conic/engineViewConic/radiusValue";
import { evaluate as internalEvaluate } from "../internal/conic/engineViewSectionReading/evaluate";
import { ellipsePerimeterRamanujan1 as perimeter } from "../internal/ellipse-atlas/ellipsePerimeterRamanujan1";

/** Shared conic operations. */
export namespace AutoMovieGeometryConicOperations {
  export const AD = internalAD;
  export const CHAIN_RAY_HIT = internalCHAIN_RAY_HIT;
  /**
   * Approximate the perimeter in the semi-axes' unit by Ramanujan's first formula.
   *
   * Both axes may be zero. A negative axis or an unrepresentable perimeter throws.
   */
  export function ellipsePerimeterRamanujan1(a: number, b: number): number {
    return perimeter(a, b);
  }
  export const evaluate = internalEvaluate;
  export type ICompiledChainSection = internalICompiledChainSection;
  export const locateCompiledArc = internalLocateCompiledArc;
  export const of = internalOf;
  export const radiusValue = internalRadiusValue;
  export const solveCompiledArcRay = internalSolveCompiledArcRay;
}

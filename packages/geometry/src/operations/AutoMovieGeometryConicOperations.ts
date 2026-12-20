import { AD as internalAD } from "../internal/conic/engineConicFieldJet/AD";
import { CHAIN_RAY_HIT as internalCHAIN_RAY_HIT } from "../internal/conic/engineViewChain/CHAIN_RAY_HIT";
import { evaluate as internalEvaluate } from "../internal/conic/engineViewSectionReading/evaluate";
import type { ICompiledChainSection as internalICompiledChainSection } from "../internal/conic/engineViewChain/ICompiledChainSection";
import { locateCompiledArc as internalLocateCompiledArc } from "../internal/conic/engineViewChain/locateCompiledArc";
import { of as internalOf } from "../internal/conic/engineViewChain/of";
import { radiusValue as internalRadiusValue } from "../internal/conic/engineViewConic/radiusValue";
import { solveCompiledArcRay as internalSolveCompiledArcRay } from "../internal/conic/engineViewChain/solveCompiledArcRay";

/** Shared conic operations. */
export namespace AutoMovieGeometryConicOperations {
  export const AD = internalAD;
  export const CHAIN_RAY_HIT = internalCHAIN_RAY_HIT;
  export const evaluate = internalEvaluate;
  export type ICompiledChainSection = internalICompiledChainSection;
  export const locateCompiledArc = internalLocateCompiledArc;
  export const of = internalOf;
  export const radiusValue = internalRadiusValue;
  export const solveCompiledArcRay = internalSolveCompiledArcRay;
}

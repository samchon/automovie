/**
 * Shared operations on cubic pieces of time, as the curves of a motion store them:
 * four coefficients from the lowest order up, in seconds since the begin of the piece.
 *
 * Whoever writes, reads, cuts or bounds such a curve calls these, so that all compute
 * the same bits.
 *
 * @module
 */
export type { ICubicHullBounds } from "../internal/cubic-piece/ICubicHullBounds";
export type { ICubicRange } from "../internal/cubic-piece/ICubicRange";
export type { ICurveSpot } from "../internal/cubic-piece/ICurveSpot";
export { cubicAcceleration } from "../internal/cubic-piece/cubicAcceleration";
export { cubicArcLength3 } from "../internal/cubic-piece/cubicArcLength3";
export { cubicHullBounds } from "../internal/cubic-piece/cubicHullBounds";
export { cubicRange } from "../internal/cubic-piece/cubicRange";
export { cubicRate } from "../internal/cubic-piece/cubicRate";
export { cubicTravel } from "../internal/cubic-piece/cubicTravel";
export { cubicTurns } from "../internal/cubic-piece/cubicTurns";
export { cubicValue } from "../internal/cubic-piece/cubicValue";
export { curveKnotSecond } from "../internal/cubic-piece/curveKnotSecond";
export { locateCurvePass } from "../internal/cubic-piece/locateCurvePass";
export { locateCurvePiece } from "../internal/cubic-piece/locateCurvePiece";
export { readStagedCurve } from "../internal/cubic-piece/readStagedCurve";
export { restartCubicPiece } from "../internal/cubic-piece/restartCubicPiece";
export { stagedCurveVariation } from "../internal/cubic-piece/stagedCurveVariation";
export { stagedCurveVaries } from "../internal/cubic-piece/stagedCurveVaries";
export { writeCubicPiece } from "../internal/cubic-piece/writeCubicPiece";

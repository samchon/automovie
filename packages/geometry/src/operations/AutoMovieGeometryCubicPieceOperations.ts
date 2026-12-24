import type { ICubicRange as internalICubicRange } from "../internal/cubic-piece/ICubicRange";
import type { ICurveSpot as internalICurveSpot } from "../internal/cubic-piece/ICurveSpot";
import { cubicAcceleration as internalCubicAcceleration } from "../internal/cubic-piece/cubicAcceleration";
import { cubicRange as internalCubicRange } from "../internal/cubic-piece/cubicRange";
import { cubicRate as internalCubicRate } from "../internal/cubic-piece/cubicRate";
import { cubicTravel as internalCubicTravel } from "../internal/cubic-piece/cubicTravel";
import { cubicTurns as internalCubicTurns } from "../internal/cubic-piece/cubicTurns";
import { cubicValue as internalCubicValue } from "../internal/cubic-piece/cubicValue";
import { curveKnotSecond as internalCurveKnotSecond } from "../internal/cubic-piece/curveKnotSecond";
import { locateCurvePiece as internalLocateCurvePiece } from "../internal/cubic-piece/locateCurvePiece";
import { readStagedCurve as internalReadStagedCurve } from "../internal/cubic-piece/readStagedCurve";
import { restartCubicPiece as internalRestartCubicPiece } from "../internal/cubic-piece/restartCubicPiece";
import { writeCubicPiece as internalWriteCubicPiece } from "../internal/cubic-piece/writeCubicPiece";

/**
 * Shared operations on cubic pieces of time, as the curves of a motion store them:
 * four coefficients from the lowest order up, in seconds since the begin of the piece.
 *
 * Whoever writes, reads, cuts or bounds such a curve calls these, so that all compute
 * the same bits.
 */
export namespace AutoMovieGeometryCubicPieceOperations {
  export type ICubicRange = internalICubicRange;
  export type ICurveSpot = internalICurveSpot;
  export const cubicAcceleration = internalCubicAcceleration;
  export const cubicRange = internalCubicRange;
  export const cubicRate = internalCubicRate;
  export const cubicTravel = internalCubicTravel;
  export const cubicTurns = internalCubicTurns;
  export const cubicValue = internalCubicValue;
  export const curveKnotSecond = internalCurveKnotSecond;
  export const locateCurvePiece = internalLocateCurvePiece;
  export const readStagedCurve = internalReadStagedCurve;
  export const restartCubicPiece = internalRestartCubicPiece;
  export const writeCubicPiece = internalWriteCubicPiece;
}

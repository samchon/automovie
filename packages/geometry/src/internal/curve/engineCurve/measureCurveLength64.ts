import {
  type IAutoMovieError,
  type IAutoMovieGeometryError,
  type IAutoMovieMeasureCurveLength64,
  type IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { measure } from "../engineCurveLengthQuadrature64/measure";

/**
 * Measure a curve's length in millimetres to a permitted deviation.
 *
 * Report the observed difference separately from any interval proof.
 */
export function measureCurveLength64<ErrorT extends IAutoMovieError = never>(
  pieces: readonly (IAutoMovieMeasureCurveLength64.IPiece | IAutoMovieMeasureCurveLength64.ICheckedPiece<ErrorT>)[],
  deviationMm: number,
): IAutoMovieResult<IAutoMovieMeasureCurveLength64.IMeasurement, ErrorT | IAutoMovieGeometryError, null> {
  if (deviationMm <= 0)
    return reject("Curve length needs a positive permitted deviation", "$input.deviationMm", deviationMm);
  if (pieces.length === 0)
    return reject("Curve length needs an original piece", "$input.pieces", pieces.length);

  // Closed derivative charts are admitted before either numerical observation.
  for (const piece of pieces) {
    const limit: number | undefined = piece.speedBounds?.maxPanels;
    if (limit !== undefined && (!Number.isSafeInteger(limit) || limit < 1))
      return reject("A speed bound needs a positive integer panel limit", "$input.pieces.speedBounds.maxPanels", limit);
    const {
      start: a,
      end: b,
    }: IAutoMovieMeasureCurveLength64.IPieces[number]["domain"] = piece.domain;
    // A finite domain can still overflow its own width.
    if (b <= a || b - a === Infinity)
      return reject("Curve length needs increasing representable domains", "$input.pieces.domain", piece.domain);
  }
  const estimate = measure(
    pieces,
    deviationMm,
    true,
    true,
  );
  if (!estimate.success) return estimate;
  const warnings = estimate.warnings;
  const measured = estimate.value;
  if (measured.invalidSpeedBounds)
    return reject("Expected nonnegative ordered speed bounds", "$input.pieces.speedBounds", undefined, warnings);
  if (measured.overflowedDerivative)
    return reject(
      "Curve length original world derivatives or speed overflow",
      "$input.pieces.derivative",
      undefined,
      warnings,
    );
  if (measured.collapsedNode)
    return reject(
      "Curve length quadrature nodes are not representable inside their panels",
      "$input.pieces.domain",
      undefined,
      warnings,
    );
  if (measured.overflowedContribution || measured.underflowingContribution)
    return reject(
      "Curve speed integration contribution is not representable",
      "$input.pieces",
      undefined,
      warnings,
    );
  // Detects overflow of this code's own integration, not an invalid input.
  if (measured.lengthMm === Infinity)
    return reject("Curve speed integration overflow", "$input.pieces", undefined, warnings);
  const value: IAutoMovieMeasureCurveLength64.IMeasurement = {
    lengthMm: measured.lengthMm,
    differenceMm: measured.differenceMm,
    errorBoundMm: measured.errorBoundMm,
    accuracy: measured.errorBoundMm !== null && measured.errorBoundMm <= deviationMm
      ? "proven"
      : pieces.some((piece) => piece.speedBounds === undefined) ? "sampled" : "undecided",
  };
  return { ...estimate, value };

  function reject(
    reason: string,
    path: string,
    observed?: unknown,
    warnings?: readonly ErrorT[],
  ): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError | ErrorT> {
    const failure = refuseGeometry("measurement", reason, {
      path,
      value: observed,
    });
    return warnings === undefined ? failure : { ...failure, warnings };
  }
}

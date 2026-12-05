import { type IAutoMovieCurveLengthMeasurement64, type IAutoMovieCurveLengthQuadrature64, type IAutoMovieMeasureCurveLength64 } from "@automovie/interface";
import { AutoMovieEngineCurveLengthQuadrature64 } from "../../../geometry/AutoMovieEngineCurveLengthQuadrature64";

/**
 * Estimate a curve's length and panel discrepancy in millimetres.
 *
 * Panels range from 1 to 1024, default 1. The caller sets convergence criteria.
 * Invalid arithmetic throws.
 */
export function measureCurveLength64(
  pieces: IAutoMovieMeasureCurveLength64.IPieces,
  subdivisions: number = 1,
): IAutoMovieCurveLengthMeasurement64 {
  if (subdivisions < 1 || subdivisions > 1024)
    throw new Error("Curve length subdivisions must be an integer in [1,1024]");
  if (pieces.length === 0)
    throw new Error("Curve length needs an original piece");

  // Closed derivative charts are admitted before either numerical observation.
  for (const piece of pieces) {
    const {
      start: a,
      end: b,
    }: IAutoMovieMeasureCurveLength64.IPieces[number]["domain"] = piece.domain;
    // A finite domain can still overflow its own width.
    if (b <= a || b - a === Infinity)
      throw new Error("Curve length needs increasing representable domains");
  }
  const measured: IAutoMovieCurveLengthQuadrature64.IMeasureResult =
    AutoMovieEngineCurveLengthQuadrature64.measure(
      pieces,
      subdivisions,
      true,
    );
  if (measured.overflowedDerivative)
    throw new Error(
      "Curve length original world derivatives or speed overflow",
    );
  if (measured.collapsedNode)
    throw new Error(
      "Curve length quadrature nodes are not representable inside their panels",
    );
  if (measured.overflowedContribution || measured.underflowingContribution)
    throw new Error(
      "Curve speed integration contribution is not representable",
    );
  // Detects overflow of this code's own integration, not an invalid input.
  if (measured.coarseMm === Infinity || measured.fineMm === Infinity)
    throw new Error("Curve speed integration overflow");
  return {
    lengthMm: measured.fineMm,
    differenceMm: Math.abs(measured.fineMm - measured.coarseMm),
  };
}

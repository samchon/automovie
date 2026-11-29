import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieCurveLengthMeasurement64,
  IAutoMovieCurveLengthQuadrature64,
  IAutoMovieMeasureCurveLength64,
} from "@automovie/interface";

import { overflowsBinary64 } from "../../../math/internal/overflowsBinary64";
import { AutoMovieEngineCurveLengthQuadrature64 } from "../../AutoMovieEngineCurveLengthQuadrature64";
import { assertCurve64 } from "./assertCurve64";

/*
 * Integrate a cubic curve's physical speed with composite eight-point
 * Gauss-Legendre quadrature. Controls use millimetres, so the returned length
 * uses millimetres independently of the curve's phase unit or piece widths.
 * Doubling the subdivisions supplies an observed difference, not an error
 * bound. The original interior-only finite-final policy remains: endpoint-only
 * speed overflow and underflowed contributions do not add admission failures
 * here.
 */
export function measureCubicCurveLength64(
  curve: IAutoMovieCubicBezierCurve64,
  subdivisions: number = 1,
): IAutoMovieCurveLengthMeasurement64 {
  assertCurve64(curve);
  if (subdivisions < 1 || subdivisions > 1024)
    throw new Error("Cubic length subdivisions must be an integer in [1,1024]");
  const measured: IAutoMovieCurveLengthQuadrature64.IMeasureResult =
    AutoMovieEngineCurveLengthQuadrature64.measure(
      curve.spans.map(
        (
          p: AutoMovieCubicBezierControls3,
        ): [
          readonly {
            /*
             * Original closed parameter interval, admitted by the
             * caller.
             */
            domain: IAutoMovieMeasureCurveLength64.IPieces[number]["domain"];
            /*
             * Original world derivative in mm per interval-parameter unit.
             */
            derivative: (
              parameter: number,
            ) => readonly [number, number, number];
          }[],
          number,
          boolean,
        ][0][number] => ({
          domain: { start: 0, end: 1 },
          derivative: derivativeOf(p),
        }),
      ),
      subdivisions,
      false,
    );
  // Detects overflow of this code's own integration, not an invalid input.
  if (measured.fineMm === Infinity || measured.coarseMm === Infinity)
    throw new Error("Cubic speed integration overflow");
  return {
    lengthMm: measured.fineMm,
    differenceMm: Math.abs(measured.fineMm - measured.coarseMm),
  };
}

/*
 * The Bernstein derivative of one span in local t, from its three control
 * differences, each computed once.
 */
function derivativeOf(
  p: AutoMovieCubicBezierControls3,
): (t: number) => Readonly<AutoMovieVector3Tuple> {
  const differences: number[][] = [0, 1, 2].map((i: number): number[] =>
    [0, 1, 2].map((axis: number): number => p[i + 1]![axis]! - p[i]![axis]!),
  );
  // Detects overflow of this code's own control differences, which leaves the
  // speed unreadable.
  if (differences.some((d: number[]): boolean => d.some(overflowsBinary64)))
    throw new Error("Cubic speed integration overflow");
  return (t: number): Readonly<AutoMovieVector3Tuple> => {
    const s: number = 1 - t;
    function component(axis: number): number {
      return (
        3 *
        (s * s * differences[0]![axis]! +
          2 * s * t * differences[1]![axis]! +
          t * t * differences[2]![axis]!)
      );
    }
    return [component(0), component(1), component(2)];
  };
}

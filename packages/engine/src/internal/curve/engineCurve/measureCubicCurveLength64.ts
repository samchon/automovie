import { type AutoMovieCubicBezierControls3, type AutoMovieVector3Tuple, type IAutoMovieCubicBezierCurve64, type IAutoMovieCurveLengthMeasurement64, type IAutoMovieCurveLengthQuadrature64, type IAutoMovieMeasureCurveLength64 } from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineCurveLengthQuadrature64 } from "../../../geometry/AutoMovieEngineCurveLengthQuadrature64";

import { assertCurve64 } from "./assertCurve64";

/**
 * Estimate an admitted cubic curve's length in millimetres.
 *
 * Integrates eight interior Gauss–Legendre nodes per panel (1 to 1024, default
 * 1), then again at twice the panels. Returns the finer length and the
 * difference as a diagnostic. Throws on overflow.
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
            /** Closed parameter interval, admitted by the caller. */
            domain: IAutoMovieMeasureCurveLength64.IPieces[number]["domain"];
            /** World derivative in mm per interval-parameter unit. */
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

/**
 * Read one span's Bernstein derivative in local t.
 *
 * Its three control differences are each computed once.
 */
function derivativeOf(
  p: AutoMovieCubicBezierControls3,
): (t: number) => Readonly<AutoMovieVector3Tuple> {
  const differences: number[][] = [0, 1, 2].map((i: number): number[] =>
    [0, 1, 2].map((axis: number): number => p[i + 1]![axis]! - p[i]![axis]!),
  );
  // Detects overflow of this code's own control differences, which leaves the
  // speed unreadable.
  if (
    differences.some((d: number[]): boolean =>
      d.some(AutoMovieEngineMath.overflowsBinary64),
    )
  )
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

import type { AutoMovieVector2Tuple } from "@automovie/interface";

import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";

const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

/*
 * A proper crossing is determined by four exact represented-point signs.
 */
export function solidChartCrosses(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
  c: Readonly<AutoMovieVector2Tuple>,
  d: Readonly<AutoMovieVector2Tuple>,
): boolean {
  return (
    orientSolidChart(a, b, c) * orientSolidChart(a, b, d) < 0 &&
    orientSolidChart(c, d, a) * orientSolidChart(c, d, b) < 0
  );
}

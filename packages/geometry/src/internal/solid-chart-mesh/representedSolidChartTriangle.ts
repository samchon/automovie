import { AutoMovieGeometrySolidChartMeshOperations } from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

/*
 * The planner's triangle rule in one output cover: a phase span under half the
 * period (at most half without indexed phases) and a strict centroid on the
 * positive side of every edge.
 */
export function representedSolidChartTriangle(
  points: readonly Readonly<AutoMovieVector2Tuple>[],
  period: number | undefined,
  indexed: boolean,
): boolean {
  const phases: number[] = points.map(
    (point: Readonly<AutoMovieVector2Tuple>): number => point[1],
  );
  const span: number = Math.max(...phases) - Math.min(...phases);
  if (
    period !== undefined &&
    (span > period / 2 || (indexed && span === period / 2))
  )
    return false;
  const center: Readonly<AutoMovieVector2Tuple> = [
    points[0]![0] / 3 + points[1]![0] / 3 + points[2]![0] / 3,
    points[0]![1] / 3 + points[1]![1] / 3 + points[2]![1] / 3,
  ];
  return points.every(
    (point: Readonly<AutoMovieVector2Tuple>, index: number): boolean =>
      orientSolidChart(point, points[(index + 1) % 3]!, center) > 0,
  );
}

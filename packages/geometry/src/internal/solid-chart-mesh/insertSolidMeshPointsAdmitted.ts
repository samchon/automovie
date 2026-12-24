import type { AutoMovieVector2Tuple } from "@automovie/interface";

import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import type { IInsertSolidMeshPointsBoundary } from "./IInsertSolidMeshPointsBoundary";
import { representedSolidChartTriangle } from "./representedSolidChartTriangle";

const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

/*
 * Every cavity edge must see the point, and its actual output triangle must
 * have a represented strict interior.
 */
export function insertSolidMeshPointsAdmitted(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edge: IInsertSolidMeshPointsBoundary,
  point: Readonly<AutoMovieVector2Tuple>,
  period: number | undefined,
  indexed: boolean,
): boolean {
  const a: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.a)!;
  const b: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.b)!;
  const visibleA: Readonly<AutoMovieVector2Tuple> = [
    a[0],
    a[1] + edge.first * (period ?? 0),
  ];
  const visibleB: Readonly<AutoMovieVector2Tuple> = [
    b[0],
    b[1] + edge.last * (period ?? 0),
  ];
  return (
    orientSolidChart(visibleA, visibleB, point) > 0 &&
    representedSolidChartTriangle([point, visibleA, visibleB], period, indexed)
  );
}

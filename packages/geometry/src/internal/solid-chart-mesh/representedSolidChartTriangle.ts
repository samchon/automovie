import type { AutoMovieVector2Tuple } from "@automovie/interface";

import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";

const orientSolidChart =
  AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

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
  const p0: Readonly<AutoMovieVector2Tuple> = points[0]!;
  const p1: Readonly<AutoMovieVector2Tuple> = points[1]!;
  const p2: Readonly<AutoMovieVector2Tuple> = points[2]!;
  if (period !== undefined) {
    const v0: number = p0[1];
    const v1: number = p1[1];
    const v2: number = p2[1];
    const maxV: number = v0 > v1 ? (v0 > v2 ? v0 : v2) : v1 > v2 ? v1 : v2;
    const minV: number = v0 < v1 ? (v0 < v2 ? v0 : v2) : v1 < v2 ? v1 : v2;
    const span: number = maxV - minV;
    if (span > period / 2 || (indexed && span === period / 2)) return false;
  }
  const center: Readonly<AutoMovieVector2Tuple> = [
    p0[0] / 3 + p1[0] / 3 + p2[0] / 3,
    p0[1] / 3 + p1[1] / 3 + p2[1] / 3,
  ];
  return (
    orientSolidChart(p0, p1, center) > 0 &&
    orientSolidChart(p1, p2, center) > 0 &&
    orientSolidChart(p2, p0, center) > 0
  );
}

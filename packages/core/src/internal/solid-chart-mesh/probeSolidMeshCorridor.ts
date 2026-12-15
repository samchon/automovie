import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
} from "@automovie/interface";

import { AutoMovieCoreSolidMeshConstraints } from "../../geometry/AutoMovieCoreSolidMeshConstraints";
import { orientSolidChart } from "./orientSolidChart";
import { probeSolidMeshDistance } from "./probeSolidMeshDistance";
import { witnessSolidChartTriangle } from "./witnessSolidChartTriangle";

/*
 * A witnessed probe on the left of one boundary edge, null when that edge
 * admits no represented corridor, or a named arithmetic failure.
 */
export function probeSolidMeshCorridor(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  edge: IAutoMovieSolidMeshConstraints.ISegment,
  period: number | undefined,
): IAutoMovieResult<Readonly<AutoMovieVector2Tuple> | null, IAutoMovieGeometryError, null> {
  const first: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.a)!;
  const stored: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.b)!;
  const end: Readonly<AutoMovieVector2Tuple> = [
    stored[0],
    stored[1] + edge.turn * (period ?? 0),
  ];
  const middle: Readonly<AutoMovieVector2Tuple> =
    AutoMovieCoreSolidMeshConstraints.midpoint(first, end);
  const dx: number = end[0] - first[0];
  const dy: number = end[1] - first[1];
  const length: number = Math.hypot(dx, dy);
  let clearance: number = length / 2;
  const edgeA: number = edge.a;
  const edgeB: number = edge.b;
  const edgeTurn: number = edge.turn;
  const midU: number = middle[0];
  const midV: number = first[1] === end[1] ? first[1] : first[1] / 2 + end[1] / 2;
  const stride: number = period ?? 0;
  for (let i: number = 0; i < edges.length; ++i) {
    const other: IAutoMovieSolidMeshConstraints.ISegment = edges[i]!;
    const a: Readonly<AutoMovieVector2Tuple> = vertices.get(other.a)!;
    const b: Readonly<AutoMovieVector2Tuple> = vertices.get(other.b)!;
    const uMin: number = a[0] < b[0] ? a[0] : b[0];
    const uMax: number = a[0] > b[0] ? a[0] : b[0];
    if (uMax <= midU - clearance || uMin >= midU + clearance) continue;
    const same: boolean =
      (other.a === edgeA && other.b === edgeB && other.turn === edgeTurn) ||
      (other.a === edgeB && other.b === edgeA && other.turn === -edgeTurn);
    const shiftStart: number =
      period === undefined ? 0 : Math.round((midV - a[1]) / period) - 1;
    const shiftEnd: number = period === undefined ? 0 : shiftStart + 2;
    for (let image: number = shiftStart; image <= shiftEnd; ++image) {
      const cy: number = a[1] + image * stride;
      const dY: number = b[1] + (image + other.turn) * stride;
      if (
        same &&
        ((a[0] === first[0] &&
          cy === first[1] &&
          b[0] === end[0] &&
          dY === end[1]) ||
          (b[0] === first[0] &&
            dY === first[1] &&
            a[0] === end[0] &&
            cy === end[1]))
      )
        continue;
      const dist: number = probeSolidMeshDistance(
        middle,
        [a[0], cy],
        [b[0], dY],
      );
      if (dist < clearance) clearance = dist;
    }
  }
  // Another constraint through this edge's midpoint, or an edge too short to measure, leaves this edge no corridor.
  if (!(clearance > 0) || !(length > 0)) return { success: true, value: null };
  for (let attempt: number = 0; attempt < 64; attempt++) {
    const step: number = clearance / 4;
    const probe: Readonly<AutoMovieVector2Tuple> = [
      middle[0] - (dy / length) * step,
      middle[1] + (dx / length) * step,
    ];
    if (orientSolidChart(first, end, probe) > 0) {
      const witness: IAutoMovieResult<boolean, IAutoMovieGeometryError, null> = witnessSolidChartTriangle(
        vertices,
        edges,
        edge,
        probe,
        period,
      );
      if (!witness.success) return witness;
      if (witness.value) return { success: true, value: probe };
    }
    clearance /= 2;
  }
  return { success: true, value: null };
}

import { AutoMovieGeometrySolidChartMeshOperations } from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import { AutoMovieGeometrySolidMeshConstraints } from "../../geometry/solid/AutoMovieGeometrySolidMeshConstraints";
import { AutoMovieGeometrySortedSearchOperations } from "../../operations/AutoMovieGeometrySortedSearchOperations";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
} from "@automovie/interface";

import type { ISolidMeshProbeIndex } from "./ISolidMeshProbeIndex";

import { probeSolidMeshDistance } from "./probeSolidMeshDistance";
import { witnessSolidChartTriangle } from "./witnessSolidChartTriangle";

const searchSorted = AutoMovieGeometrySortedSearchOperations.searchSorted;
const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

/*
 * A witnessed probe on the left of one boundary edge, null when that edge
 * admits no represented corridor, or a named arithmetic failure.
 */
export function probeSolidMeshCorridor(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  edge: IAutoMovieSolidMeshConstraints.ISegment,
  period: number | undefined,
  index?: ISolidMeshProbeIndex,
): IAutoMovieResult<Readonly<AutoMovieVector2Tuple> | null, IAutoMovieGeometryError, null> {
  const first: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.a)!;
  const stored: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.b)!;
  const end: Readonly<AutoMovieVector2Tuple> = [
    stored[0],
    stored[1] + edge.turn * (period ?? 0),
  ];
  const middle: Readonly<AutoMovieVector2Tuple> =
    AutoMovieGeometrySolidMeshConstraints.midpoint(first, end);
  const dx: number = end[0] - first[0];
  const dy: number = end[1] - first[1];
  const length: number = Math.hypot(dx, dy);
  let clearance: number = length / 2;
  const edgeA: number = edge.a;
  const edgeB: number = edge.b;
  const edgeTurn: number = edge.turn;
  const midU: number = middle[0];
  const midV: number = first[1] === end[1]
    ? first[1]
    : first[1] / 2 + end[1] / 2;
  const stride: number = period ?? 0;
  if (index !== undefined) {
    const edgeUMin: Float64Array = index.edgeUMin;
    const edgeUMax: Float64Array = index.edgeUMax;
    const edgeAIds: Int32Array = index.edgeA;
    const edgeBIds: Int32Array = index.edgeB;
    const edgeTurns: Int32Array = index.edgeTurn;
    const edgeAX: Float64Array = index.edgeAX;
    const edgeAY: Float64Array = index.edgeAY;
    const edgeBX: Float64Array = index.edgeBX;
    const edgeBY: Float64Array = index.edgeBY;
    const blockSize: number = index.blockSize;
    const blockMaxU: Float64Array = index.blockMaxU;
    const upper: number = searchSorted(
      edgeUMin,
      midU + clearance,
      "left",
      index.edgeCount,
    );
    const lastBlock: number = Math.floor((upper - 1) / blockSize);
    for (let b: number = lastBlock; b >= 0; --b) {
      if (blockMaxU[b]! <= midU - clearance) continue;
      const start: number = b * blockSize;
      const stop: number = Math.min(upper - 1, start + blockSize - 1);
      for (let i: number = stop; i >= start; --i) {
        if (
          edgeUMax[i]! <= midU - clearance ||
          edgeUMin[i]! >= midU + clearance
        )
          continue;
        const oa: number = edgeAIds[i]!;
        const ob: number = edgeBIds[i]!;
        const ot: number = edgeTurns[i]!;
        const ax: number = edgeAX[i]!;
        const ay: number = edgeAY[i]!;
        const bx: number = edgeBX[i]!;
        const by: number = edgeBY[i]!;
        const same: boolean =
          (oa === edgeA && ob === edgeB && ot === edgeTurn) ||
          (oa === edgeB && ob === edgeA && ot === -edgeTurn);
        const shiftStart: number =
          period === undefined ? 0 : Math.round((midV - ay) / period) - 1;
        const shiftEnd: number = period === undefined ? 0 : shiftStart + 2;
        for (let image: number = shiftStart; image <= shiftEnd; ++image) {
          const cy: number = ay + image * stride;
          const dY: number = by + (image + ot) * stride;
          if (
            same &&
            ((ax === first[0] &&
              cy === first[1] &&
              bx === end[0] &&
              dY === end[1]) ||
              (bx === first[0] &&
                dY === first[1] &&
                ax === end[0] &&
                cy === end[1]))
          )
            continue;
          const dist: number = probeSolidMeshDistance(
            middle,
            [ax, cy],
            [bx, dY],
          );
          if (dist < clearance) clearance = dist;
        }
      }
    }
  } else {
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
        index,
      );
      if (!witness.success) return witness;
      if (witness.value) return { success: true, value: probe };
    }
    clearance /= 2;
  }
  return { success: true, value: null };
}

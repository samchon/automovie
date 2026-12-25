import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidMeshConstraints } from "../../geometry/solid/AutoMovieGeometrySolidMeshConstraints";
import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import * as AutoMovieGeometrySortedSearchOperations from "../../operations/AutoMovieGeometrySortedSearchOperations";
import type { ISolidMeshProbeIndex } from "./ISolidMeshProbeIndex";
import { witnessSolidChartTriangle } from "./witnessSolidChartTriangle";
import { hypotBinary64 } from "../binary64/binary64Operations";

const searchSorted = AutoMovieGeometrySortedSearchOperations.searchSorted;
const orientSolidChart =
  AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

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
): IAutoMovieResult<
  Readonly<AutoMovieVector2Tuple> | null,
  IAutoMovieGeometryError,
  null
> {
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
  const length: number = hypotBinary64(dx, dy);
  let clearance: number = length / 2;
  const edgeA: number = edge.a;
  const edgeB: number = edge.b;
  const edgeTurn: number = edge.turn;
  const midU: number = middle[0];
  const midY: number = middle[1];
  const midV: number =
    first[1] === end[1] ? first[1] : first[1] / 2 + end[1] / 2;
  const stride: number = period ?? 0;
  const firstX: number = first[0];
  const firstY: number = first[1];
  const endX: number = end[0];
  const endY: number = end[1];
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
            ((ax === firstX && cy === firstY && bx === endX && dY === endY) ||
              (bx === firstX && dY === firstY && ax === endX && cy === endY))
          )
            continue;
          const dist: number = segmentDistance(midU, midY, ax, cy, bx, dY);
          if (dist < clearance) clearance = dist;
        }
      }
    }
  } else {
    for (let i: number = 0; i < edges.length; ++i) {
      const other: IAutoMovieSolidMeshConstraints.ISegment = edges[i]!;
      const a: Readonly<AutoMovieVector2Tuple> = vertices.get(other.a)!;
      const b: Readonly<AutoMovieVector2Tuple> = vertices.get(other.b)!;
      const ax: number = a[0];
      const ay: number = a[1];
      const bx: number = b[0];
      const by: number = b[1];
      const uMin: number = ax < bx ? ax : bx;
      const uMax: number = ax > bx ? ax : bx;
      if (uMax <= midU - clearance || uMin >= midU + clearance) continue;
      const same: boolean =
        (other.a === edgeA && other.b === edgeB && other.turn === edgeTurn) ||
        (other.a === edgeB && other.b === edgeA && other.turn === -edgeTurn);
      const shiftStart: number =
        period === undefined ? 0 : Math.round((midV - ay) / period) - 1;
      const shiftEnd: number = period === undefined ? 0 : shiftStart + 2;
      for (let image: number = shiftStart; image <= shiftEnd; ++image) {
        const cy: number = ay + image * stride;
        const dY: number = by + (image + other.turn) * stride;
        if (
          same &&
          ((ax === firstX && cy === firstY && bx === endX && dY === endY) ||
            (bx === firstX && dY === firstY && ax === endX && cy === endY))
        )
          continue;
        const dist: number = segmentDistance(midU, midY, ax, cy, bx, dY);
        if (dist < clearance) clearance = dist;
      }
    }
  }
  // Another constraint through this edge's midpoint, or an edge too short to measure, leaves this edge no corridor.
  if (clearance <= 0 || length <= 0) return { success: true, value: null };
  for (let attempt: number = 0; attempt < 64; attempt++) {
    const step: number = clearance / 4;
    const probe: Readonly<AutoMovieVector2Tuple> = [
      midU - (dy / length) * step,
      midY + (dx / length) * step,
    ];
    if (orientSolidChart(first, end, probe) > 0) {
      const witness: IAutoMovieResult<boolean, IAutoMovieGeometryError, null> =
        witnessSolidChartTriangle(vertices, edges, edge, probe, period, index);
      if (!witness.success) return witness;
      if (witness.value) return { success: true, value: probe };
    }
    clearance /= 2;
  }
  return { success: true, value: null };
}

/**
 * Measure how far a point lies from a segment.
 *
 * Two ends that round to one place give the distance to that place. The number only proposes a probe, and a witness
 * decides on it.
 */
function segmentDistance(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const dx: number = bx - ax;
  const dy: number = by - ay;
  const length: number = hypotBinary64(dx, dy);
  const x: number = px - ax;
  const y: number = py - ay;
  if (length === 0) return hypotBinary64(x, y);
  const u: number = dx / length;
  const v: number = dy / length;
  const at: number = Math.max(0, Math.min(length, x * u + y * v));
  return hypotBinary64(x - at * u, y - at * v);
}

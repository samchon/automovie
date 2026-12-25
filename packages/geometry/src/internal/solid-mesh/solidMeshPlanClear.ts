import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidMeshConstraints } from "../../geometry/solid/IAutoMovieSolidMeshConstraints";
import * as AutoMovieGeometrySolidChartMeshOperations from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import * as AutoMovieGeometrySolidConstructionOperations from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import * as AutoMovieGeometrySolidMeshOperations from "../../operations/AutoMovieGeometrySolidMeshOperations";
import * as AutoMovieGeometrySortedSearchOperations from "../../operations/AutoMovieGeometrySortedSearchOperations";
import type { ISolidMeshProbeIndex } from "../solid-chart-mesh/ISolidMeshProbeIndex";
import type { ISolidMeshPlanSortedVertices } from "./ISolidMeshPlanSortedVertices";

const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;
const isOnSolidChartSegment = AutoMovieGeometrySolidConstructionOperations.isOnSolidChartSegment;
const searchSorted = AutoMovieGeometrySortedSearchOperations.searchSorted;
const solidMeshConstraintsImages = AutoMovieGeometrySolidMeshOperations.solidMeshConstraintsImages;

/** Refuse third vertices, edge crossings and coincident diagonals. */
export function solidMeshPlanClear(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  candidate: IAutoMovieSolidMeshConstraints.ISegment,
  period: number | undefined,
  edgeIndex?: ISolidMeshProbeIndex,
  sortedVertices?: ISolidMeshPlanSortedVertices,
): IAutoMovieResult<boolean, IAutoMovieGeometryError, null> {
  const a: Readonly<AutoMovieVector2Tuple> = vertices.get(candidate.a)!;
  const stored: Readonly<AutoMovieVector2Tuple> = vertices.get(candidate.b)!;
  const stride: number = period ?? 0;
  const b: Readonly<AutoMovieVector2Tuple> = [
    stored[0],
    stored[1] + candidate.turn * stride,
  ];
  if (a[0] === b[0] && a[1] === b[1]) return { success: true, value: false };
  const minU: number = a[0] < b[0] ? a[0] : b[0];
  const maxU: number = a[0] > b[0] ? a[0] : b[0];
  const minV: number = a[1] < b[1] ? a[1] : b[1];
  const maxV: number = a[1] > b[1] ? a[1] : b[1];
  const candA: number = candidate.a;
  const candB: number = candidate.b;
  const candTurn: number = candidate.turn;

  if (sortedVertices !== undefined) {
    const vIds: Int32Array = sortedVertices.ids;
    const vU: Float64Array = sortedVertices.u;
    const vV: Float64Array = sortedVertices.v;
    const vCount: number = vIds.length;
    const lo: number = searchSorted(vU, minU, "left", vCount);
    for (let i: number = lo; i < vCount && vU[i]! <= maxU; ++i) {
      const id: number = vIds[i]!;
      const pu: number = vU[i]!;
      const pv: number = vV[i]!;
      const shifts: number[] = solidMeshConstraintsImages(
        pv,
        a[1],
        b[1],
        period,
      );
      for (let s: number = 0; s < shifts.length; ++s) {
        const turn: number = shifts[s]!;
        if ((id === candA && turn === 0) || (id === candB && turn === candTurn))
          continue;
        const y: number = pv + turn * stride;
        if (y < minV || y > maxV) continue;
        if (isOnSolidChartSegment(a, b, [pu, y]))
          return { success: true, value: false };
      }
    }
  } else {
    for (const entry of vertices) {
      const [id, point]: [number, Readonly<AutoMovieVector2Tuple>] = entry;
      if (point[0] < minU || point[0] > maxU) continue;
      const shifts: number[] = solidMeshConstraintsImages(
        point[1],
        a[1],
        b[1],
        period,
      );
      for (const turn of shifts) {
        if ((id === candA && turn === 0) || (id === candB && turn === candTurn))
          continue;
        const y: number = point[1] + turn * stride;
        if (y < minV || y > maxV) continue;
        if (isOnSolidChartSegment(a, b, [point[0], y]))
          return { success: true, value: false };
      }
    }
  }

  if (edgeIndex !== undefined) {
    const edgeUMax: Float64Array = edgeIndex.edgeUMax;
    const edgeA: Int32Array = edgeIndex.edgeA;
    const edgeB: Int32Array = edgeIndex.edgeB;
    const edgeTurn: Int32Array = edgeIndex.edgeTurn;
    const edgeAX: Float64Array = edgeIndex.edgeAX;
    const edgeAY: Float64Array = edgeIndex.edgeAY;
    const edgeBX: Float64Array = edgeIndex.edgeBX;
    const edgeBY: Float64Array = edgeIndex.edgeBY;
    const blockSize: number = edgeIndex.blockSize;
    const blockMaxU: Float64Array = edgeIndex.blockMaxU;
    const upper: number = searchSorted(
      edgeIndex.edgeUMin,
      maxU,
      "right",
      edgeIndex.edgeCount,
    );
    const lastBlock: number = Math.floor((upper - 1) / blockSize);
    for (let blk: number = lastBlock; blk >= 0; --blk) {
      if (blockMaxU[blk]! < minU) continue;
      const start: number = blk * blockSize;
      const stop: number = Math.min(upper - 1, start + blockSize - 1);
      for (let i: number = stop; i >= start; --i) {
        if (edgeUMax[i]! < minU) continue;
        const ea: number = edgeA[i]!;
        const eb: number = edgeB[i]!;
        const et: number = edgeTurn[i]!;
        if (
          (ea === candA && eb === candB && et === candTurn) ||
          (ea === candB && eb === candA && et === -candTurn)
        )
          return { success: true, value: false };
        const fx: number = edgeAX[i]!;
        const fy: number = edgeAY[i]!;
        const lx: number = edgeBX[i]!;
        const ly: number = edgeBY[i]!;
        const shifts: number[] = solidMeshConstraintsImages(
          fy,
          a[1],
          b[1],
          period,
        );
        for (let s: number = 0; s < shifts.length; ++s) {
          const turn: number = shifts[s]!;
          const cy: number = fy + turn * stride;
          const dy: number = ly + (turn + et) * stride;
          if ((cy < minV && dy < minV) || (cy > maxV && dy > maxV)) continue;
          const c: Readonly<AutoMovieVector2Tuple> = [fx, cy];
          const d: Readonly<AutoMovieVector2Tuple> = [lx, dy];
          if (
            orientSolidChart(a, b, c) * orientSolidChart(a, b, d) < 0 &&
            orientSolidChart(c, d, a) * orientSolidChart(c, d, b) < 0
          )
            return { success: true, value: false };
        }
      }
    }
    return { success: true, value: true };
  }

  for (let i: number = 0; i < edges.length; ++i) {
    const edge: IAutoMovieSolidMeshConstraints.ISegment = edges[i]!;
    if (
      (edge.a === candA && edge.b === candB && edge.turn === candTurn) ||
      (edge.a === candB && edge.b === candA && edge.turn === -candTurn)
    )
      return { success: true, value: false };
    const first: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.a)!;
    const last: Readonly<AutoMovieVector2Tuple> = vertices.get(edge.b)!;
    if (
      (first[0] < minU &&
      last[0] < minU) ||
      (first[0] > maxU &&
      last[0] > maxU)
    )
      continue;
    const shifts: number[] = solidMeshConstraintsImages(
      first[1],
      a[1],
      b[1],
      period,
    );
    for (const turn of shifts) {
      const cy: number = first[1] + turn * stride;
      const dy: number = last[1] + (turn + edge.turn) * stride;
      if ((cy < minV && dy < minV) || (cy > maxV && dy > maxV)) continue;
      const c: Readonly<AutoMovieVector2Tuple> = [first[0], cy];
      const d: Readonly<AutoMovieVector2Tuple> = [last[0], dy];
      if (
        orientSolidChart(a, b, c) * orientSolidChart(a, b, d) < 0 &&
        orientSolidChart(c, d, a) * orientSolidChart(c, d, b) < 0
      )
        return { success: true, value: false };
    }
  }
  return { success: true, value: true };
}

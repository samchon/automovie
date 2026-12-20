import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import { AutoMovieGeometrySolidChartMeshOperations } from "../../operations/AutoMovieGeometrySolidChartMeshOperations";
import { AutoMovieGeometrySolidConstructionOperations } from "../../operations/AutoMovieGeometrySolidConstructionOperations";
import { AutoMovieGeometrySortedSearchOperations } from "../../operations/AutoMovieGeometrySortedSearchOperations";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
} from "@automovie/interface";

import type { ISolidMeshProbeIndex } from "./ISolidMeshProbeIndex";

import { solidChartCrosses } from "./solidChartCrosses";
import { solidChartImages } from "./solidChartImages";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const isOnSolidChartSegment = AutoMovieGeometrySolidConstructionOperations.isOnSolidChartSegment;
const searchSorted = AutoMovieGeometrySortedSearchOperations.searchSorted;
const orientSolidChart = AutoMovieGeometrySolidChartMeshOperations.orientSolidChart;

export function witnessSolidChartTriangle(
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  edges: readonly IAutoMovieSolidMeshConstraints.ISegment[],
  edge: IAutoMovieSolidMeshConstraints.ISegment,
  probe: Readonly<AutoMovieVector2Tuple>,
  period?: number,
  index?: ISolidMeshProbeIndex,
): IAutoMovieResult<boolean, IAutoMovieGeometryError, null> {
  const a: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(edge.a);
  const stored: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
    edge.b,
  );
  if (a === undefined || stored === undefined)
    return refuseGeometry("mesh", "probe edge has an unavailable original endpoint");
  const stride: number = period ?? 0;
  const b: Readonly<AutoMovieVector2Tuple> = [
    stored[0],
    stored[1] + edge.turn * stride,
  ];
  const side: number = orientSolidChart(a, b, probe);
  if (side === 0) return { success: true, value: false };
  const first: Readonly<AutoMovieVector2Tuple> = side > 0 ? a : b;
  const second: Readonly<AutoMovieVector2Tuple> = side > 0 ? b : a;
  const minimum: number = Math.min(a[1], b[1], probe[1]);
  const maximum: number = Math.max(a[1], b[1], probe[1]);
  if (
    period !== undefined &&
    (period <= 0 || maximum - minimum > period * (1 + 16 * Number.EPSILON))
  )
    return { success: true, value: false };
  const middle: number =
    minimum === maximum ? minimum : minimum / 2 + maximum / 2;
  // Earcut 3.0.2, isEar (ISC, mapbox/earcut src/earcut.js:131-141).
  // Only phase needs lifting. Keep boundary equality for the exact signs.
  const left: number = Math.min(a[0], b[0], probe[0]);
  const right: number = Math.max(a[0], b[0], probe[0]);
  if (index !== undefined) {
    const vertexCount: number = index.vertexCount;
    const vertexIds: Int32Array = index.vertexIds;
    const vertexU: Float64Array = index.vertexU;
    const vertexV: Float64Array = index.vertexV;
    const lo: number = searchSorted(vertexU, left, "left", vertexCount);
    for (let i: number = lo; i < vertexCount && vertexU[i]! <= right; ++i) {
      const id: number = vertexIds[i]!;
      const pu: number = vertexU[i]!;
      const pv: number = vertexV[i]!;
      const shifts: number[] = solidChartImages(pv, middle, period);
      for (let s: number = 0; s < shifts.length; ++s) {
        const lift: number = shifts[s]!;
        if (
          (id === edge.a && lift === 0) ||
          (id === edge.b && lift === edge.turn)
        )
          continue;
        const y: number = pv + lift * stride;
        if (y < minimum || y > maximum) continue;
        const lifted: Readonly<AutoMovieVector2Tuple> = [pu, y];
        if (
          orientSolidChart(first, second, lifted) >= 0 &&
          orientSolidChart(second, probe, lifted) >= 0 &&
          orientSolidChart(probe, first, lifted) >= 0
        )
          return { success: true, value: false };
      }
    }
    const edgeUMax: Float64Array = index.edgeUMax;
    const edgeTurn: Int32Array = index.edgeTurn;
    const edgeAX: Float64Array = index.edgeAX;
    const edgeAY: Float64Array = index.edgeAY;
    const edgeBX: Float64Array = index.edgeBX;
    const edgeBY: Float64Array = index.edgeBY;
    const blockSize: number = index.blockSize;
    const blockMaxU: Float64Array = index.blockMaxU;
    const upper: number = searchSorted(
      index.edgeUMin,
      right,
      "right",
      index.edgeCount,
    );
    const lastBlock: number = Math.floor((upper - 1) / blockSize);
    for (let blk: number = lastBlock; blk >= 0; --blk) {
      if (blockMaxU[blk]! < left) continue;
      const start: number = blk * blockSize;
      const stop: number = Math.min(upper - 1, start + blockSize - 1);
      for (let i: number = stop; i >= start; --i) {
        if (edgeUMax[i]! < left) continue;
        const c0x: number = edgeAX[i]!;
        const c0y: number = edgeAY[i]!;
        const dx: number = edgeBX[i]!;
        const dy0: number = edgeBY[i]!;
        const turn: number = edgeTurn[i]!;
        const end: number = dy0 + turn * stride;
        const centre: number = c0y === end ? c0y : c0y / 2 + end / 2;
        const shifts: number[] = solidChartImages(centre, middle, period);
        for (let s: number = 0; s < shifts.length; ++s) {
          const lift: number = shifts[s]!;
          const cy: number = c0y + lift * stride;
          const dy: number = lift === 0 ? end : dy0 + (lift + turn) * stride;
          if ((cy < minimum && dy < minimum) || (cy > maximum && dy > maximum))
            continue;
          const c: Readonly<AutoMovieVector2Tuple> = [c0x, cy];
          const d: Readonly<AutoMovieVector2Tuple> = [dx, dy];
          if (
            solidChartCrosses(a, probe, c, d) ||
            solidChartCrosses(b, probe, c, d) ||
            isOnSolidChartSegment(c, d, probe)
          )
            return { success: true, value: false };
        }
      }
    }
    return { success: true, value: true };
  }
  const incident: Set<number> = new Set();
  for (let i: number = 0; i < edges.length; ++i) {
    const boundary: IAutoMovieSolidMeshConstraints.ISegment = edges[i]!;
    const pa: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      boundary.a,
    );
    if (pa !== undefined && pa[0] >= left && pa[0] <= right)
      incident.add(boundary.a);
    const pb: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      boundary.b,
    );
    if (pb !== undefined && pb[0] >= left && pb[0] <= right)
      incident.add(boundary.b);
  }
  for (const id of incident) {
    const point: Readonly<AutoMovieVector2Tuple> = vertices.get(id)!;
    const shifts: number[] = solidChartImages(point[1], middle, period);
    for (const lift of shifts) {
      if (
        (id === edge.a && lift === 0) ||
        (id === edge.b && lift === edge.turn)
      )
        continue;
      const y: number = point[1] + lift * stride;
      if (y < minimum || y > maximum) continue;
      const lifted: Readonly<AutoMovieVector2Tuple> = [point[0], y];
      if (
        orientSolidChart(first, second, lifted) >= 0 &&
        orientSolidChart(second, probe, lifted) >= 0 &&
        orientSolidChart(probe, first, lifted) >= 0
      )
        return { success: true, value: false };
    }
  }
  for (const boundary of edges) {
    const c0: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      boundary.a,
    );
    const storedD: Readonly<AutoMovieVector2Tuple> | undefined = vertices.get(
      boundary.b,
    );
    if (c0 === undefined || storedD === undefined)
      return refuseGeometry("mesh", "probe constraint has an unavailable original endpoint");
    if (
      (c0[0] < left &&
      storedD[0] < left) ||
      (c0[0] > right &&
      storedD[0] > right)
    )
      continue;
    const end: number = storedD[1] + boundary.turn * stride;
    const centre: number = c0[1] === end ? c0[1] : c0[1] / 2 + end / 2;
    const shifts: number[] = solidChartImages(centre, middle, period);
    for (const lift of shifts) {
      const cy: number = c0[1] + lift * stride;
      const dy: number = lift === 0
        ? end
        : storedD[1] + (lift + boundary.turn) * stride;
      if ((cy < minimum &&
        dy < minimum) || (cy > maximum &&
        dy > maximum))
        continue;
      const c: Readonly<AutoMovieVector2Tuple> = [c0[0], cy];
      const d: Readonly<AutoMovieVector2Tuple> = [storedD[0], dy];
      if (
        solidChartCrosses(a, probe, c, d) ||
        solidChartCrosses(b, probe, c, d) ||
        isOnSolidChartSegment(c, d, probe)
      )
        return { success: true, value: false };
    }
  }
  return { success: true, value: true };
}

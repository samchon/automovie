import {
  type AutoMovieBernsteinGrid64,
  type AutoMovieVector3Tuple,
  type IAutoMovieLocalHermiteField64,
  type IAutoMovieLocalHermiteStream64,
  type IAutoMoviePlanLocalHermite64,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { prepareSegment } from "../../keyframes/keyframeSearch/prepareSegment";
import { searchSorted } from "../../sorted-search/searchSorted";
import { addLineStation } from "../addLineStation";
import { clone as clone64 } from "../engineCurveMath64/clone";
import { scale as scale64 } from "../engineCurveMath64/scale";
import type { LocalHermite64Counts } from "./LocalHermite64Counts";
import type { LocalHermite64FaceRange } from "./LocalHermite64FaceRange";
import type { LocalHermite64Leaf } from "./LocalHermite64Leaf";
import type { LocalHermite64Plan } from "./LocalHermite64Plan";
import type { LocalHermite64Vertex } from "./LocalHermite64Vertex";
import { planLocalHermite64 } from "./planLocalHermite64";
import { triangulateParameterCell64 } from "./triangulateParameterCell64";

/** Flatten a 4x4 bicubic Bernstein grid once into 48 scalars. */
function flattenGrid(grid: AutoMovieBernsteinGrid64): Float64Array {
  const flat: Float64Array = new Float64Array(48);
  for (let r: number = 0; r < 4; ++r) {
    const row = grid[r]!;
    for (let c: number = 0; c < 4; ++c) {
      const pt = row[c]!;
      const o: number = (r * 4 + c) * 3;
      flat[o] = pt[0];
      flat[o + 1] = pt[1];
      flat[o + 2] = pt[2];
    }
  }
  return flat;
}

/** Stream a local Hermite field's tessellation in chunks, then its summary. */
export function* tessellateLocalHermite64(
  input: IAutoMovieLocalHermiteStream64.IInput,
): Generator<
  IAutoMovieLocalHermiteStream64.IChunk,
  IAutoMovieLocalHermiteStream64.ISummary,
  void
> {
  const prepared: IAutoMoviePlanLocalHermite64.IResult =
    planLocalHermite64(input);
  const field: IAutoMovieLocalHermiteField64.IPrepared = prepared.field;
  const plan: (interval: number) => LocalHermite64Plan = prepared.plan;
  const stationCount: number = input.stations.length;
  // Read station coordinates once so interval widths are never re-read per vertex.
  const stations: Float64Array = new Float64Array(stationCount);
  for (let i: number = 0; i < stationCount; ++i)
    stations[i] = input.stations[i]!;

  function norm(p: AutoMovieVector3Tuple): number {
    return hypotBinary64(p[0], p[1], p[2]);
  }
  function pushEdgeParameters(
    p: LocalHermite64Plan,
    end: boolean,
    target: Set<number>,
  ): void {
    const leaves = p.leaves;
    for (let i: number = 0; i < leaves.length; ++i) {
      const c: LocalHermite64Leaf = leaves[i]!;
      if (end ? c.t1 === 1 : c.t0 === 0) {
        target.add(c.u0);
        target.add(c.u1);
      }
    }
  }
  function zeros(): LocalHermite64Counts {
    return {
      cells: 0,
      vertices: 0,
      triangles: 0,
      omittedZeroAreaTriangles: 0,
      unresolvedVertexNormals: 0,
      maxErrorBoundMm: 0,
    };
  }
  let current: LocalHermite64Plan = plan(0),
    incoming: Map<number, LocalHermite64Vertex> = new Map(),
    nextIndex: number = input.vertexOffset ?? 0;
  const summary: IAutoMovieLocalHermiteStream64.ISummary = {
    intervals: input.paths.length - 1,
    omittedIntervals: 0,
    vertices: 0,
    triangles: 0,
    diagnostics: [],
  };
  for (let j: number = 0; j < summary.intervals; j++) {
    const next: LocalHermite64Plan = plan(j + 1);
    const endSet: Set<number> = new Set();
    pushEdgeParameters(current, true, endSet);
    pushEdgeParameters(next, false, endSet);
    const endParameters: number[] = [...endSet].sort(
      (a: number, b: number): number => a - b,
    );
    const outgoing: Map<number, LocalHermite64Vertex> = new Map();
    const firstEdge: Map<number, LocalHermite64Vertex> | undefined =
      incoming.size === 0 ? new Map() : undefined;
    function fresh(): IAutoMovieLocalHermiteStream64.IChunk {
      return {
        interval: j,
        vertexStart: nextIndex,
        positions: [],
        normals: [],
        physicalVertexIds: [],
        indices: [],
        construction: [],
        diagnostics: [],
        counts: zeros(),
        faceRanges: [],
      };
    }
    let chunk: IAutoMovieLocalHermiteStream64.IChunk = fresh();
    function qualify(): void {
      chunk.diagnostics.push(
        input.stationInterpolation === "ruled"
          ? "Ruled intervals have station C0 only. Shared station normals use the right incident secant, with the last station left-sided; normal display does not establish C1, immersion, injectivity or source fidelity."
          : "Analytic normals use right-sided path derivatives at knots; C1, immersion, injectivity and source-surface fidelity require separate qualification.",
      );
      if (chunk.counts.unresolvedVertexNormals)
        chunk.diagnostics.push(
          `Unresolved analytic vertex normals: ${chunk.counts.unresolvedVertexNormals}`,
        );
      if (chunk.counts.omittedZeroAreaTriangles)
        chunk.diagnostics.push(
          `Omitted zero-area triangles: ${chunk.counts.omittedZeroAreaTriangles}`,
        );
    }
    if (current.reason) {
      const reason: string = `interval.${j}: ${current.reason}`;
      chunk.diagnostics.push(reason);
      summary.diagnostics.push(reason);
      summary.omittedIntervals++;
      yield chunk;
      incoming = outgoing;
      current = next;
      continue;
    }
    try {
      const horizontal: Map<number, Set<number>> = new Map(),
        vertical: Map<number, Set<number>> = new Map();
      for (const cell of current.leaves) {
        addLineStation(horizontal, cell.t0, cell.u0);
        addLineStation(horizontal, cell.t0, cell.u1);
        addLineStation(horizontal, cell.t1, cell.u0);
        addLineStation(horizontal, cell.t1, cell.u1);
        addLineStation(vertical, cell.u0, cell.t0);
        addLineStation(vertical, cell.u0, cell.t1);
        addLineStation(vertical, cell.u1, cell.t0);
        addLineStation(vertical, cell.u1, cell.t1);
      }
      for (const u of incoming.keys()) addLineStation(horizontal, 0, u);
      for (const u of endParameters) addLineStation(horizontal, 1, u);
      const hs: Map<number, number[]> = new Map();
      for (const [k, v] of horizontal)
        hs.set(k, [...v].sort((a: number, b: number): number => a - b));
      const vs: Map<number, number[]> = new Map();
      for (const [k, v] of vertical)
        vs.set(k, [...v].sort((a: number, b: number): number => a - b));
      const vertices: Map<string, LocalHermite64Vertex> = new Map();
      const cells: readonly IAutoMovieLocalHermiteField64.ICell[] =
        current.cells;
      // Flatten each cell's 4x4 grid lazily once per cell instead of calling
      // gridValue + gridTangent on every interior vertex.
      const flatCells: (Float64Array | undefined)[] = new Array(cells.length);
      const invStationWidth: number = 1 / (stations[j + 1]! - stations[j]!);
      // The last cell opens a span too, so the search counts one end more.
      const locate: (u: number) => number = prepareSegment(
        cells.length + 1,
        (index: number): number => cells[index]!.u0,
        "next",
      );
      function jet(u: number, t: number): IAutoMovieLocalHermiteField64.IJet {
        if (t === 0 || t === 1) return field.station(j + t, u);
        const cellIndex: number = locate(u);
        const cell: IAutoMovieLocalHermiteField64.ICell = cells[cellIndex]!;
        let flat: Float64Array | undefined = flatCells[cellIndex];
        if (flat === undefined) {
          flat = flattenGrid(cell.grid);
          flatCells[cellIndex] = flat;
        }
        const cellWidth: number = cell.u1 - cell.u0;
        const invCellWidth: number = 1 / cellWidth;
        const x: number = (u - cell.u0) * invCellWidth;

        const st: number = 1 - t;
        const st2: number = st * st;
        const t2: number = t * t;
        const bt0: number = st2 * st;
        const bt1: number = 3 * st2 * t;
        const bt2: number = 3 * st * t2;
        const bt3: number = t2 * t;
        const dtScale: number = 3 * invStationWidth;
        const dt0: number = st2 * dtScale;
        const dt1: number = 2 * st * t * dtScale;
        const dt2: number = t2 * dtScale;

        const sx: number = 1 - x;
        const sx2: number = sx * sx;
        const x2: number = x * x;
        const bx0: number = x === 0 ? 1 : x === 1 ? 0 : sx2 * sx;
        const bx1: number = x === 0 || x === 1 ? 0 : 3 * sx2 * x;
        const bx2: number = x === 0 || x === 1 ? 0 : 3 * sx * x2;
        const bx3: number = x === 1 ? 1 : x === 0 ? 0 : x2 * x;
        const dxScale: number = 3 * invCellWidth;
        const dx0: number = sx2 * dxScale;
        const dx1: number = 2 * sx * x * dxScale;
        const dx2: number = x2 * dxScale;

        let px: number = 0,
          py: number = 0,
          pz: number = 0;
        let dux: number = 0,
          duy: number = 0,
          duz: number = 0;
        let dtx: number = 0,
          dty: number = 0,
          dtz: number = 0;
        let prevX: number = 0,
          prevY: number = 0,
          prevZ: number = 0;
        for (let c: number = 0; c < 4; ++c) {
          const o0: number = c * 3;
          const o1: number = 12 + o0;
          const o2: number = 24 + o0;
          const o3: number = 36 + o0;
          const cx: number =
            bt0 * flat[o0]! +
            bt1 * flat[o1]! +
            bt2 * flat[o2]! +
            bt3 * flat[o3]!;
          const cy: number =
            bt0 * flat[o0 + 1]! +
            bt1 * flat[o1 + 1]! +
            bt2 * flat[o2 + 1]! +
            bt3 * flat[o3 + 1]!;
          const cz: number =
            bt0 * flat[o0 + 2]! +
            bt1 * flat[o1 + 2]! +
            bt2 * flat[o2 + 2]! +
            bt3 * flat[o3 + 2]!;
          const dtcx: number =
            dt0 * (flat[o1]! - flat[o0]!) +
            dt1 * (flat[o2]! - flat[o1]!) +
            dt2 * (flat[o3]! - flat[o2]!);
          const dtcy: number =
            dt0 * (flat[o1 + 1]! - flat[o0 + 1]!) +
            dt1 * (flat[o2 + 1]! - flat[o1 + 1]!) +
            dt2 * (flat[o3 + 1]! - flat[o2 + 1]!);
          const dtcz: number =
            dt0 * (flat[o1 + 2]! - flat[o0 + 2]!) +
            dt1 * (flat[o2 + 2]! - flat[o1 + 2]!) +
            dt2 * (flat[o3 + 2]! - flat[o2 + 2]!);

          const bx: number = c === 0 ? bx0 : c === 1 ? bx1 : c === 2 ? bx2 : bx3;
          px += bx * cx;
          py += bx * cy;
          pz += bx * cz;
          dtx += bx * dtcx;
          dty += bx * dtcy;
          dtz += bx * dtcz;
          if (c > 0) {
            const dxw: number = c === 1 ? dx0 : c === 2 ? dx1 : dx2;
            dux += dxw * (cx - prevX);
            duy += dxw * (cy - prevY);
            duz += dxw * (cz - prevZ);
          }
          prevX = cx;
          prevY = cy;
          prevZ = cz;
        }
        return {
          position: [px, py, pz],
          pathPartial: [dux, duy, duz],
          stationPartial: [dtx, dty, dtz],
        };
      }
      function vertex(u: number, t: number): LocalHermite64Vertex {
        const key: string = `${u}:${t}`;
        const existing: LocalHermite64Vertex | undefined =
          vertices.get(key) ??
          (t === 0 ? incoming.get(u) : t === 1 ? outgoing.get(u) : undefined);
        if (existing) return existing;
        const value: IAutoMovieLocalHermiteField64.IJet = jet(u, t),
          n: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
            value.pathPartial,
            value.stationPartial,
          ),
          length: number = norm(n);
        const regular: boolean = length > 0;
        const result: LocalHermite64Vertex = {
          index: nextIndex++,
          position: scale64(value.position, 0.001),
          normal: regular ? scale64(n, 1 / length) : [0, 0, 0],
          identity:
            t === 0 || t === 1
              ? `${input.topologyDomain}:station:${j + t}:u:${u}`
              : `${input.topologyDomain}:interval:${j}:u:${u}:t:${t}`,
        };
        vertices.set(key, result);
        if (t === 1) outgoing.set(u, result);
        else if (t === 0 && firstEdge !== undefined) firstEdge.set(u, result);
        chunk.positions.push(
          result.position[0],
          result.position[1],
          result.position[2],
        );
        chunk.normals.push(result.normal[0], result.normal[1], result.normal[2]);
        chunk.physicalVertexIds.push(result.identity);
        chunk.counts.vertices++;
        summary.vertices++;
        if (!regular) chunk.counts.unresolvedVertexNormals++;
        return result;
      }
      for (const cell of current.leaves) {
        let counted: boolean = false;
        const boundary: [number, number][] = [];
        const bottom = hs.get(cell.t0)!;
        const bLo: number = searchSorted(bottom, cell.u0, "left");
        const bHi: number = searchSorted(bottom, cell.u1, "right");
        for (let k: number = bLo; k < bHi; ++k)
          boundary.push([bottom[k]!, cell.t0]);
        const right = vs.get(cell.u1)!;
        const rLo: number = searchSorted(right, cell.t0, "left");
        const rHi: number = searchSorted(right, cell.t1, "right");
        for (let k: number = rLo + 1; k < rHi; ++k)
          boundary.push([cell.u1, right[k]!]);
        const top = hs.get(cell.t1)!;
        const tLo: number = searchSorted(top, cell.u0, "left");
        const tHi: number = searchSorted(top, cell.u1, "right");
        for (let k: number = tHi - 2; k >= tLo; --k)
          boundary.push([top[k]!, cell.t1]);
        const left = vs.get(cell.u0)!;
        const lLo: number = searchSorted(left, cell.t0, "left");
        const lHi: number = searchSorted(left, cell.t1, "right");
        for (let k: number = lHi - 2; k > lLo; --k)
          boundary.push([cell.u0, left[k]!]);

        for (const samples of triangulateParameterCell64(
          boundary,
          (sample: [number, number]): [number, number] => sample,
        )) {
          if (chunk.counts.vertices + 3 > input.maxVerticesPerChunk) {
            qualify();
            yield chunk;
            chunk = fresh();
          }
          const a: LocalHermite64Vertex = vertex(samples[0][0], samples[0][1]),
            b: LocalHermite64Vertex = vertex(samples[1][0], samples[1][1]),
            c: LocalHermite64Vertex = vertex(samples[2][0], samples[2][1]);
          let range: LocalHermite64FaceRange | undefined = chunk.faceRanges.at(
            -1,
          );
          if (
            !range ||
            range.patch !== cell.patch ||
            range.u0 !== cell.u0 ||
            range.u1 !== cell.u1 ||
            range.t0 !== cell.t0 ||
            range.t1 !== cell.t1
          ) {
            range = {
              patch: cell.patch,
              u0: cell.u0,
              u1: cell.u1,
              t0: cell.t0,
              t1: cell.t1,
              triangleStart: chunk.indices.length / 3,
              triangleCount: 0,
              omittedZeroAreaTriangles: 0,
            };
            chunk.faceRanges.push(range);
            if (!counted) {
              chunk.counts.cells++;
              counted = true;
            }
            if (cell.error > chunk.counts.maxErrorBoundMm)
              chunk.counts.maxErrorBoundMm = cell.error;
          }
          const pa = a.position;
          const pb = b.position;
          const pc = c.position;
          const abx: number = pb[0] - pa[0];
          const aby: number = pb[1] - pa[1];
          const abz: number = pb[2] - pa[2];
          const acx: number = pc[0] - pa[0];
          const acy: number = pc[1] - pa[1];
          const acz: number = pc[2] - pa[2];
          const area: number = hypotBinary64(
            aby * acz - abz * acy,
            abz * acx - abx * acz,
            abx * acy - aby * acx,
          );
          if (area === 0) {
            range.omittedZeroAreaTriangles++;
            chunk.counts.omittedZeroAreaTriangles++;
          } else {
            chunk.indices.push(a.index, b.index, c.index);
            range.triangleCount++;
            chunk.counts.triangles++;
            summary.triangles++;
          }
        }
      }
      const lines: [number, Map<number, LocalHermite64Vertex>][] =
        firstEdge !== undefined
          ? [
              [j, firstEdge],
              [j + 1, outgoing],
            ]
          : [[j + 1, outgoing]];
      for (const [station, edge] of lines)
        chunk.construction.push({
          id: input.paths[station]!.name,
          closed: false,
          points: [...edge]
            .sort(
              (
                [a]: [number, LocalHermite64Vertex],
                [b]: [number, LocalHermite64Vertex],
              ): number => a - b,
            )
            .map(
              ([, v]: [number, LocalHermite64Vertex]): AutoMovieVector3Tuple =>
                clone64(v.position),
            ),
        });
      qualify();
      yield chunk;
    } catch (error) {
      const message: string =
        error instanceof Error ? error.message : "unresolved emission";
      const reason: string = `interval.${j}: ${message.startsWith("resource-unprocessed:") ? message : `arithmetic-unprocessed: ${message}`}`;
      chunk.diagnostics.push(reason);
      summary.diagnostics.push(reason);
      summary.omittedIntervals++;
      qualify();
      yield chunk;
    }
    incoming = outgoing;
    current = next;
  }
  return summary;
}

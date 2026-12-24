import type { IAutoMovieSubdivisionTopology } from "@automovie/interface";

import type { ISubdivisionStencilRows } from "../subdivision-fitting/ISubdivisionStencilRows";
import { refineSubdivisionStencilsCsr } from "../subdivision-fitting/refineSubdivisionStencilsCsr";
import { decaySubdivisionSharpness } from "../subdivision-refinement/decaySubdivisionSharpness";
import { prepareSubdivisionRingPositionWeights } from "../subdivision-ring/prepareSubdivisionRingPositionWeights";

/**
 * Catmull-Clark limit position rows in CSR format directly from a quad
 * topology without rebuilding graph faces or allocating per-vertex Maps.
 *
 * Smooth and boundary vertices apply the Halstead-Kass-DeRose / cubic B-spline
 * masks straight from `topology.fanEdges`, `topology.fanCorners` and quad
 * diagonals. Interior crease-adjacent vertices compose one CSR refinement step
 * with `prepareSubdivisionRingPositionWeights`, matching
 * `limitSubdivisionTopologyRows`.
 */
export function limitSubdivisionTopologyRowsCsr(
  topology: IAutoMovieSubdivisionTopology,
  source: ISubdivisionStencilRows,
): ISubdivisionStencilRows {
  const vertexCount: number = topology.vertexCount;
  const edgeCount: number = topology.edgeSharpness.length;
  const faceBase: number = vertexCount + edgeCount;
  const colCount: number = source.columnCount;

  const faceOffsets: number[] = topology.faceOffsets;
  const faceVertices: number[] = topology.faceVertices;
  const edgeVertices: number[] = topology.edgeVertices;
  const edgeCorners: number[] = topology.edgeCorners;
  const edgeSharpness: number[] = topology.edgeSharpness;
  const cornerFaces: number[] = topology.cornerFaces;
  const fanEdgeOffsets: number[] = topology.fanEdgeOffsets;
  const fanEdges: number[] = topology.fanEdges;
  const fanCornerOffsets: number[] = topology.fanCornerOffsets;
  const fanCorners: number[] = topology.fanCorners;

  const custom: Uint8Array = new Uint8Array(vertexCount);
  let hasCustom: boolean = false;
  for (let e: number = 0; e < edgeCount; ++e) {
    if (edgeCorners[2 * e + 1] !== -1 && edgeSharpness[e]! > 0) {
      custom[edgeVertices[2 * e]!] = 1;
      custom[edgeVertices[2 * e + 1]!] = 1;
      hasCustom = true;
    }
  }

  const nextRows: ISubdivisionStencilRows | null = hasCustom
    ? refineSubdivisionStencilsCsr(topology, source)
    : null;
  const ringCache: Map<string, number[]> | null = hasCustom
    ? new Map<string, number[]>()
    : null;

  const srcOffsets: Int32Array = source.offsets;
  const srcIndices: Int32Array = source.indices;
  const srcWeights: Float64Array = source.weights;

  const accWeights: Float64Array = new Float64Array(colCount);
  const accMark: Int32Array = new Int32Array(colCount);
  let stamp: number = 0;
  let activeCols: Int32Array = new Int32Array(
    Math.min(Math.max(16, colCount), 64),
  );
  let activeCount: number = 0;

  function addRow(
    rOffsets: Int32Array,
    rIndices: Int32Array,
    rWeights: Float64Array,
    rowIndex: number,
    scale: number,
  ): void {
    if (scale === 0) return;
    const start: number = rOffsets[rowIndex]!;
    const end: number = rOffsets[rowIndex + 1]!;
    for (let k: number = start; k < end; ++k) {
      const col: number = rIndices[k]!;
      const contribution: number = rWeights[k]! * scale;
      if (accMark[col] !== stamp) {
        accMark[col] = stamp;
        accWeights[col] = contribution;
        if (activeCount === activeCols.length) {
          const grown: Int32Array = new Int32Array(activeCols.length * 2);
          grown.set(activeCols);
          activeCols = grown;
        }
        activeCols[activeCount++] = col;
      } else {
        accWeights[col] = accWeights[col]! + contribution;
      }
    }
  }

  const outOffsets: Int32Array = new Int32Array(vertexCount + 1);
  let outCap: number = Math.max(32, source.indices.length * 2);
  let outIndices: Int32Array = new Int32Array(outCap);
  let outWeights: Float64Array = new Float64Array(outCap);
  let outWrite: number = 0;

  for (let v: number = 0; v < vertexCount; ++v) {
    ++stamp;
    activeCount = 0;
    const eStart: number = fanEdgeOffsets[v]!;
    const eEnd: number = fanEdgeOffsets[v + 1]!;
    const eCount: number = eEnd - eStart;
    const cStart: number = fanCornerOffsets[v]!;
    const cEnd: number = fanCornerOffsets[v + 1]!;
    const n: number = cEnd - cStart;

    if (custom[v] === 1 && nextRows !== null && ringCache !== null) {
      const sharpness: number[] = new Array<number>(eCount);
      for (let i: number = 0; i < eCount; ++i)
        sharpness[i] = decaySubdivisionSharpness(
          edgeSharpness[fanEdges[eStart + i]!]!,
        );
      const key: string = `${n}:${sharpness.join(",")}`;
      let ringWeights: number[] | undefined = ringCache.get(key);
      if (ringWeights === undefined) {
        ringWeights = prepareSubdivisionRingPositionWeights(sharpness, n);
        ringCache.set(key, ringWeights);
      }
      addRow(
        nextRows.offsets,
        nextRows.indices,
        nextRows.weights,
        v,
        ringWeights[0]!,
      );
      for (let i: number = 0; i < eCount; ++i)
        addRow(
          nextRows.offsets,
          nextRows.indices,
          nextRows.weights,
          vertexCount + fanEdges[eStart + i]!,
          ringWeights[1 + i]!,
        );
      for (let i: number = 0; i < n; ++i)
        addRow(
          nextRows.offsets,
          nextRows.indices,
          nextRows.weights,
          faceBase + cornerFaces[fanCorners[cStart + i]!]!,
          ringWeights[1 + eCount + i]!,
        );
    } else if (eCount === n + 1) {
      // Open boundary vertex: fanEdges[eStart] is the outgoing boundary edge
      // and fanEdges[eEnd - 1] is the entering boundary edge.
      const firstEdge: number = fanEdges[eStart]!;
      const lastEdge: number = fanEdges[eEnd - 1]!;
      const b0: number =
        edgeVertices[2 * firstEdge]! + edgeVertices[2 * firstEdge + 1]! - v;
      const b1: number =
        edgeVertices[2 * lastEdge]! + edgeVertices[2 * lastEdge + 1]! - v;
      addRow(srcOffsets, srcIndices, srcWeights, b0, 1 / 6);
      addRow(srcOffsets, srcIndices, srcWeights, v, 4 / 6);
      addRow(srcOffsets, srcIndices, srcWeights, b1, 1 / 6);
    } else {
      // Interior smooth quad vertex: (n^2 V + 4 sum(E) + sum(D)) / (n(n+5)).
      const scale: number = 1 / (n * (n + 5));
      const edgeWeight: number = 4 * scale;
      addRow(srcOffsets, srcIndices, srcWeights, v, n * n * scale);
      for (let i: number = 0; i < eCount; ++i) {
        const e: number = fanEdges[eStart + i]!;
        const far: number = edgeVertices[2 * e]! + edgeVertices[2 * e + 1]! - v;
        addRow(srcOffsets, srcIndices, srcWeights, far, edgeWeight);
      }
      for (let i: number = 0; i < n; ++i) {
        const corner: number = fanCorners[cStart + i]!;
        const f: number = cornerFaces[corner]!;
        const fStart: number = faceOffsets[f]!;
        const fSize: number = faceOffsets[f + 1]! - fStart;
        if (fSize !== 4) throw new Error(`fit face ${f} is not a quad`);
        const diag: number =
          faceVertices[fStart + ((corner - fStart + 2) & 3)]!;
        addRow(srcOffsets, srcIndices, srcWeights, diag, scale);
      }
    }

    if (outWrite + activeCount > outCap) {
      while (outWrite + activeCount > outCap) outCap *= 2;
      const nextI: Int32Array = new Int32Array(outCap);
      const nextW: Float64Array = new Float64Array(outCap);
      nextI.set(outIndices.subarray(0, outWrite));
      nextW.set(outWeights.subarray(0, outWrite));
      outIndices = nextI;
      outWeights = nextW;
    }
    for (let k: number = 0; k < activeCount; ++k) {
      const col: number = activeCols[k]!;
      const w: number = accWeights[col]!;
      if (w !== 0) {
        outIndices[outWrite] = col;
        outWeights[outWrite] = w;
        ++outWrite;
      }
    }
    outOffsets[v + 1] = outWrite;
  }

  return {
    rowCount: vertexCount,
    columnCount: colCount,
    offsets: outOffsets,
    indices: outIndices.slice(0, outWrite),
    weights: outWeights.slice(0, outWrite),
  };
}

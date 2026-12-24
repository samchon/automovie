import type {
  IAutoMovieSubdivisionTopology,
  IAutoMovieSubdivisionVertexMask,
} from "@automovie/interface";

import { decaySubdivisionSharpness } from "../subdivision-refinement/decaySubdivisionSharpness";
import { rank } from "../subdivision-refinement/rank";
import { subdivisionEdgeSmoothness } from "../subdivision-refinement/subdivisionEdgeSmoothness";
import { subdivisionVertexMask } from "../subdivision-refinement/subdivisionVertexMask";
import type { ISubdivisionStencilRows } from "./ISubdivisionStencilRows";

/**
 * Compose one Catmull-Clark step with a packed table of stencil rows.
 *
 * Rows of the result follow the refined level: old vertices, then edges, then
 * faces. Its columns are those of the source table.
 *
 * Refine a packed stencil table by one Catmull-Clark step.
 *
 * Uses a call-local Gustavson sparse row accumulator (`Float64Array` weights +
 * stamped `Int32Array` marks) to compose face, vertex and edge stencil rows in
 * O(nnz) time per row with zero module-level mutable state.
 */
export function refineSubdivisionStencils(
  topology: IAutoMovieSubdivisionTopology,
  source: ISubdivisionStencilRows,
): ISubdivisionStencilRows {
  const vertexCount: number = topology.vertexCount;
  const edgeCount: number = topology.edgeSharpness.length;
  const faceCount: number = topology.faceOffsets.length - 1;
  const faceBase: number = vertexCount + edgeCount;
  const totalRows: number = faceBase + faceCount;
  const colCount: number = source.columnCount;

  const srcOffsets: Int32Array = source.offsets;
  const srcIndices: Int32Array = source.indices;
  const srcWeights: Float64Array = source.weights;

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

  const accWeights: Float64Array = new Float64Array(colCount);
  const accMark: Int32Array = new Int32Array(colCount);
  let stamp: number = 0;
  let activeCols: Int32Array = new Int32Array(
    Math.min(Math.max(16, colCount), 64),
  );
  let activeCount: number = 0;

  function beginRow(): void {
    ++stamp;
    activeCount = 0;
  }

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

  // Phase 1: compute face rows into a compact temporary CSR so vertex and edge
  // rows can read them while streaming the final output strictly in row order.
  const fOffsets: Int32Array = new Int32Array(faceCount + 1);
  let fCap: number = Math.max(16, faceCount * 8);
  let fIndices: Int32Array = new Int32Array(fCap);
  let fWeights: Float64Array = new Float64Array(fCap);
  let fWrite: number = 0;
  for (let f: number = 0; f < faceCount; ++f) {
    beginRow();
    const begin: number = faceOffsets[f]!;
    const end: number = faceOffsets[f + 1]!;
    const weight: number = 1 / (end - begin);
    for (let c: number = begin; c < end; ++c)
      addRow(srcOffsets, srcIndices, srcWeights, faceVertices[c]!, weight);
    if (fWrite + activeCount > fCap) {
      while (fWrite + activeCount > fCap) fCap *= 2;
      const nextI: Int32Array = new Int32Array(fCap);
      const nextW: Float64Array = new Float64Array(fCap);
      nextI.set(fIndices.subarray(0, fWrite));
      nextW.set(fWeights.subarray(0, fWrite));
      fIndices = nextI;
      fWeights = nextW;
    }
    for (let k: number = 0; k < activeCount; ++k) {
      const col: number = activeCols[k]!;
      const w: number = accWeights[col]!;
      if (w !== 0) {
        fIndices[fWrite] = col;
        fWeights[fWrite] = w;
        ++fWrite;
      }
    }
    fOffsets[f + 1] = fWrite;
  }

  // Phase 2-4: stream vertex rows (0..vertexCount-1), edge rows
  // (vertexCount..faceBase-1), then copy face rows (faceBase..totalRows-1).
  const outOffsets: Int32Array = new Int32Array(totalRows + 1);
  let outCap: number = Math.max(32, fWrite * 4);
  let outIndices: Int32Array = new Int32Array(outCap);
  let outWeights: Float64Array = new Float64Array(outCap);
  let outWrite: number = 0;

  function ensureOut(needed: number): void {
    if (outWrite + needed <= outCap) return;
    while (outWrite + needed > outCap) outCap *= 2;
    const nextI: Int32Array = new Int32Array(outCap);
    const nextW: Float64Array = new Float64Array(outCap);
    nextI.set(outIndices.subarray(0, outWrite));
    nextW.set(outWeights.subarray(0, outWrite));
    outIndices = nextI;
    outWeights = nextW;
  }

  function flushOut(rowIndex: number): void {
    ensureOut(activeCount);
    for (let k: number = 0; k < activeCount; ++k) {
      const col: number = activeCols[k]!;
      const w: number = accWeights[col]!;
      if (w !== 0) {
        outIndices[outWrite] = col;
        outWeights[outWrite] = w;
        ++outWrite;
      }
    }
    outOffsets[rowIndex + 1] = outWrite;
  }

  const sharpnessScratch: number[] = [];
  for (let v: number = 0; v < vertexCount; ++v) {
    beginRow();
    const eStart: number = fanEdgeOffsets[v]!;
    const eEnd: number = fanEdgeOffsets[v + 1]!;
    const eCount: number = eEnd - eStart;
    const cStart: number = fanCornerOffsets[v]!;
    const cEnd: number = fanCornerOffsets[v + 1]!;
    const cCount: number = cEnd - cStart;
    let sharpParent: number = 0;
    let sharpChild: number = 0;
    for (let i: number = 0; i < eCount; ++i) {
      const s: number = edgeSharpness[fanEdges[eStart + i]!]!;
      if (s > 0) {
        ++sharpParent;
        if (decaySubdivisionSharpness(s) > 0) ++sharpChild;
      }
    }
    if (sharpParent <= 1) {
      // Smooth or dart vertex (rank 0 -> 0): exact unblended smooth ruleMask.
      const weight: number = 1 / (eCount * eCount);
      addRow(srcOffsets, srcIndices, srcWeights, v, (eCount - 2) / eCount);
      for (let k: number = 0; k < eCount; ++k) {
        const e: number = fanEdges[eStart + k]!;
        const far: number = edgeVertices[2 * e]! + edgeVertices[2 * e + 1]! - v;
        addRow(srcOffsets, srcIndices, srcWeights, far, weight);
      }
      for (let k: number = 0; k < cCount; ++k) {
        const f: number = cornerFaces[fanCorners[cStart + k]!]!;
        addRow(fOffsets, fIndices, fWeights, f, weight);
      }
    } else if (sharpParent === 2 && sharpChild === 2) {
      // Crease or boundary vertex (rank 1 -> 1): exact 3/4 center + 1/8 on the two sharp edges.
      addRow(srcOffsets, srcIndices, srcWeights, v, 3 / 4);
      for (let k: number = 0; k < eCount; ++k) {
        const e: number = fanEdges[eStart + k]!;
        if (edgeSharpness[e]! > 0) {
          const far: number =
            edgeVertices[2 * e]! + edgeVertices[2 * e + 1]! - v;
          addRow(srcOffsets, srcIndices, srcWeights, far, 1 / 8);
        }
      }
    } else if (rank(sharpParent) === rank(sharpChild)) {
      // Corner vertex (rank 2 -> 2): weight 1 on self.
      addRow(srcOffsets, srcIndices, srcWeights, v, 1);
    } else {
      // Semi-sharp vertex transitioning rule rank: blend parent & child masks.
      sharpnessScratch.length = eCount;
      for (let i: number = 0; i < eCount; ++i)
        sharpnessScratch[i] = edgeSharpness[fanEdges[eStart + i]!]!;
      const mask: IAutoMovieSubdivisionVertexMask = subdivisionVertexMask(
        sharpnessScratch,
        cCount,
      );
      addRow(srcOffsets, srcIndices, srcWeights, v, mask.vertex);
      const maskEdges: number[] = mask.edges;
      for (let k: number = 0; k < eCount; ++k) {
        const w: number = maskEdges[k]!;
        if (w === 0) continue;
        const e: number = fanEdges[eStart + k]!;
        const far: number = edgeVertices[2 * e]! + edgeVertices[2 * e + 1]! - v;
        addRow(srcOffsets, srcIndices, srcWeights, far, w);
      }
      const maskFaces: number[] = mask.faces;
      for (let k: number = 0; k < cCount; ++k) {
        const w: number = maskFaces[k]!;
        if (w === 0) continue;
        const f: number = cornerFaces[fanCorners[cStart + k]!]!;
        addRow(fOffsets, fIndices, fWeights, f, w);
      }
    }
    flushOut(v);
  }

  for (let e: number = 0; e < edgeCount; ++e) {
    beginRow();
    const smooth: number = subdivisionEdgeSmoothness(edgeSharpness[e]!);
    const endpoint: number = (2 - smooth) / 4;
    addRow(srcOffsets, srcIndices, srcWeights, edgeVertices[2 * e]!, endpoint);
    addRow(
      srcOffsets,
      srcIndices,
      srcWeights,
      edgeVertices[2 * e + 1]!,
      endpoint,
    );
    if (smooth !== 0) {
      const faceWeight: number = smooth / 4;
      addRow(
        fOffsets,
        fIndices,
        fWeights,
        cornerFaces[edgeCorners[2 * e]!]!,
        faceWeight,
      );
      addRow(
        fOffsets,
        fIndices,
        fWeights,
        cornerFaces[edgeCorners[2 * e + 1]!]!,
        faceWeight,
      );
    }
    flushOut(vertexCount + e);
  }

  ensureOut(fWrite);
  outIndices.set(fIndices.subarray(0, fWrite), outWrite);
  outWeights.set(fWeights.subarray(0, fWrite), outWrite);
  for (let f: number = 0; f < faceCount; ++f)
    outOffsets[faceBase + f + 1] = outWrite + fOffsets[f + 1]!;
  outWrite += fWrite;

  return {
    rowCount: totalRows,
    columnCount: colCount,
    offsets: outOffsets,
    indices: outIndices.slice(0, outWrite),
    weights: outWeights.slice(0, outWrite),
  };
}

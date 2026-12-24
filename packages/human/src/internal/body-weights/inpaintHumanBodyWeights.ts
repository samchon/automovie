import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import type { IHumanBodyRowBinding } from "./IHumanBodyRowBinding";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";
import { borrowHumanBodyWeightRows } from "./borrowHumanBodyWeightRows";

/**
 * Fill the rows without a match with the fixed-boundary minimizer of section
 * 3.2, equations 1 to 6, Abdrashitov et al. 2023, doi:10.1145/3610543.3626180.
 * Every matched and every anchored row is the fixed boundary. Negative values
 * are clamped and the row normalized, as the section says.
 *
 * The authors' `inpaint` (rin-23/RobustSkinWeightsTransferCode a60263c,
 * `src/utils.py`, MIT) takes L as twice the cotangent Laplacian, so the
 * stiffness K = -L carries whole cotangents and Q = K + K M^-1 K. Only the
 * missing vertices' columns of Q are needed. Their two-ring support needs
 * stiffness rows and mixed Voronoi areas only on the missing set and its
 * immediate neighbours. Seam copies share one unknown. Eliminating the fixed
 * rows gives Q_uu W_u = -Q_ub W_b. Factor the unscaled symmetric matrix once
 * for every joint. The right side changes, but no constraint or diagonal
 * update remains. This also avoids rescaling the objective per joint, which
 * can stall an interior solver on a short edge between two unknowns.
 *
 * Cotangent stiffness rows assemble into flat CSR typed arrays directly from
 * flat triangle triplets (libigl `fef4d6da6a` `include/igl/cotmatrix.cpp`,
 * MPL-2.0, read as an algorithm reference) with zero per-vertex `Map` tables.
 *
 * A piece of skin without any fixed row on it, or one whose block cannot be
 * factored, has no minimizer. Its vertices take the row of the nearest vertex
 * that has one and are listed in `rows.borrowed`. They stay without a row only
 * where no vertex has any.
 */
export function inpaintHumanBodyWeights(
  input: IHumanBodyRowBinding,
  missing: readonly number[],
  onSubStage?: (entry: IHumanSkinSubStageProfile) => void,
): void {
  const n: number = missing.length;
  if (n === 0) return;
  const startTime: number = onSubStage === undefined ? 0 : performance.now();
  const {
    positions,
    indices,
    coincident,
    weights,
    boneIndices,
    palette,
    rows,
  }: IHumanBodyRowBinding = input;
  const vertexCount: number = coincident.length;
  const paletteCount: number = palette.length;
  // Number missing rows first. Every later one-ring index is fixed,
  // so the same inverse map indexes the free block and the full stencil.
  const activeOf: Int32Array = new Int32Array(vertexCount).fill(-1);
  let activeCount: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const v: number = missing[i]!;
    if (coincident[v] !== v || activeOf[v] !== -1)
      throw new Error(`Expected a unique canonical body weight row at ${v}.`);
    activeOf[v] = activeCount++;
  }
  function isMissing(vertex: number): boolean {
    const index: number = activeOf[vertex]!;
    return index >= 0 && index < n;
  }
  // Pass 1: discover 1-ring neighbours of missing vertices using flat Int32Array lookups.
  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = coincident[indices[t]!]!;
    const b: number = coincident[indices[t + 1]!]!;
    const c: number = coincident[indices[t + 2]!]!;
    if (!isMissing(a) && !isMissing(b) && !isMissing(c)) continue;
    if (activeOf[a] === -1) activeOf[a] = activeCount++;
    if (activeOf[b] === -1) activeOf[b] = activeCount++;
    if (activeOf[c] === -1) activeOf[c] = activeCount++;
  }

  // Pass 2: accumulate Voronoi mixed mass and flat (row, col, val) triplets for
  // triangles incident to any active vertex (2-ring of missing).
  const mass: Float64Array = new Float64Array(activeCount);
  const rowTripCount: Int32Array = new Int32Array(activeCount);
  let tripCap: number = Math.max(64, activeCount * 24);
  let tripRow: Int32Array = new Int32Array(tripCap);
  let tripCol: Int32Array = new Int32Array(tripCap);
  let tripVal: Float64Array = new Float64Array(tripCap);
  let tripLen: number = 0;

  function ensureTrips(extra: number): void {
    const need: number = tripLen + extra;
    if (need <= tripCap) return;
    while (tripCap < need) tripCap *= 2;
    const nextRow: Int32Array = new Int32Array(tripCap);
    nextRow.set(tripRow.subarray(0, tripLen));
    tripRow = nextRow;
    const nextCol: Int32Array = new Int32Array(tripCap);
    nextCol.set(tripCol.subarray(0, tripLen));
    tripCol = nextCol;
    const nextVal: Float64Array = new Float64Array(tripCap);
    nextVal.set(tripVal.subarray(0, tripLen));
    tripVal = nextVal;
  }

  // Meyer et al. 2003, Discrete Differential-Geometry Operators, sections
  // 3.3 and 3.4. The obtuse corner receives half the area, the others a quarter.
  function corner(
    a: number,
    b: number,
    c: number,
    ab: number,
    ac: number,
    dotA: number,
    dotB: number,
    dotC: number,
    area2: number,
  ): void {
    const rowId: number = activeOf[a]!;
    if (rowId < 0) return;
    const wb: number = dotC / area2;
    const wc: number = dotB / area2;
    ensureTrips(3);
    const at: number = tripLen;
    tripRow[at] = rowId;
    tripCol[at] = a;
    tripVal[at] = wb + wc;
    tripRow[at + 1] = rowId;
    tripCol[at + 1] = b;
    tripVal[at + 1] = -wb;
    tripRow[at + 2] = rowId;
    tripCol[at + 2] = c;
    tripVal[at + 2] = -wc;
    tripLen = at + 3;
    rowTripCount[rowId] = rowTripCount[rowId]! + 3;
    mass[rowId] =
      mass[rowId]! +
      (dotA < 0
        ? area2 / 4
        : dotB < 0 || dotC < 0
          ? area2 / 8
          : (ab * wb + ac * wc) / 8);
  }

  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = coincident[indices[t]!]!;
    const b: number = coincident[indices[t + 1]!]!;
    const c: number = coincident[indices[t + 2]!]!;
    if (activeOf[a]! < 0 && activeOf[b]! < 0 && activeOf[c]! < 0) continue;
    const ax: number = positions[3 * a]!;
    const ay: number = positions[3 * a + 1]!;
    const az: number = positions[3 * a + 2]!;
    const ux: number = positions[3 * b]! - ax;
    const uy: number = positions[3 * b + 1]! - ay;
    const uz: number = positions[3 * b + 2]! - az;
    const vx: number = positions[3 * c]! - ax;
    const vy: number = positions[3 * c + 1]! - ay;
    const vz: number = positions[3 * c + 2]! - az;
    const area2: number = Math.hypot(
      uy * vz - uz * vy,
      uz * vx - ux * vz,
      ux * vy - uy * vx,
    );
    if (area2 === 0) continue;
    const ab: number = ux * ux + uy * uy + uz * uz;
    const ac: number = vx * vx + vy * vy + vz * vz;
    const da: number = ux * vx + uy * vy + uz * vz;
    const db: number = ab - da;
    const dc: number = ac - da;
    const bc: number = db + dc;
    corner(a, b, c, ab, ac, da, db, dc, area2);
    corner(b, c, a, bc, ab, db, dc, da, area2);
    corner(c, a, b, ac, bc, dc, da, db, area2);
  }

  // Bucket triplets by row in insertion order, then merge duplicates into CSR.
  const bucketStarts: Int32Array = new Int32Array(activeCount + 1);
  for (let r: number = 0; r < activeCount; ++r)
    bucketStarts[r + 1] = bucketStarts[r]! + rowTripCount[r]!;
  const bucketCursor: Int32Array = rowTripCount;
  bucketCursor.set(bucketStarts.subarray(0, activeCount));
  const bucketCols: Int32Array = new Int32Array(tripLen);
  const bucketVals: Float64Array = new Float64Array(tripLen);
  for (let k: number = 0; k < tripLen; ++k) {
    const r: number = tripRow[k]!;
    const pos: number = bucketCursor[r]!;
    bucketCursor[r] = pos + 1;
    bucketCols[pos] = tripCol[k]!;
    bucketVals[pos] = tripVal[k]!;
  }

  // Read each row's bounds before replacing its start. Each consumed triplet
  // emits at most one entry, so compaction never writes past the current read.
  const csrStarts: Int32Array = bucketStarts;
  const csrCols: Int32Array = bucketCols;
  const csrVals: Float64Array = bucketVals;
  const colSlot: Int32Array = new Int32Array(vertexCount);
  let csrLen: number = 0;
  for (let r: number = 0; r < activeCount; ++r) {
    const begin: number = bucketStarts[r]!;
    const end: number = bucketStarts[r + 1]!;
    csrStarts[r] = csrLen;
    // Only slots in this row's output prefix can be duplicates.
    // Store index + 1 so an unseen column decodes to -1 even in row 0.
    const first: number = csrLen;
    for (let k: number = begin; k < end; ++k) {
      const col: number = bucketCols[k]!;
      const val: number = bucketVals[k]!;
      const at: number = colSlot[col]! - 1;
      if (at < first) {
        colSlot[col] = csrLen + 1;
        csrCols[csrLen] = col;
        csrVals[csrLen] = val;
        ++csrLen;
      } else {
        csrVals[at] = csrVals[at]! + val;
      }
    }
  }
  csrStarts[activeCount] = csrLen;

  // Assemble Q_uu and Q_ub in original first-touch order using flat typed arrays.
  const diagonal: Float64Array = new Float64Array(n);
  let edgeCap: number = Math.max(64, n * 10);
  let edgeRow: Int32Array = new Int32Array(edgeCap);
  let edgeCol: Int32Array = new Int32Array(edgeCap);
  let edgeVal: Float64Array = new Float64Array(edgeCap);
  let edgeLen: number = 0;

  function appendEdge(row: number, column: number, value: number): void {
    if (edgeLen === edgeCap) {
      edgeCap *= 2;
      const nextRow: Int32Array = new Int32Array(edgeCap);
      nextRow.set(edgeRow);
      edgeRow = nextRow;
      const nextCol: Int32Array = new Int32Array(edgeCap);
      nextCol.set(edgeCol);
      edgeCol = nextCol;
      const nextVal: Float64Array = new Float64Array(edgeCap);
      nextVal.set(edgeVal);
      edgeVal = nextVal;
    }
    edgeRow[edgeLen] = row;
    edgeCol[edgeLen] = column;
    edgeVal[edgeLen] = value;
    ++edgeLen;
  }

  // Sparse boundary RHS entries accumulated per missing row in L1-resident scratch
  // while preserving the exact global first-touch joint order.
  const slotRank: Int32Array = new Int32Array(paletteCount).fill(-1);
  let boundarySlotCount: number = 0;
  const rowBVal: Float64Array = new Float64Array(paletteCount);
  const rowBUsed: Int32Array = new Int32Array(paletteCount);
  const rowBTouched: Int32Array = new Int32Array(paletteCount).fill(-1);
  let rowBCount: number = 0;
  let currentRowIndex: number = -1;
  let rhsCap: number = Math.max(64, n * 2);
  let rhsRow: Int32Array = new Int32Array(rhsCap);
  let rhsSlot: Int32Array = new Int32Array(rhsCap);
  let rhsVal: Float64Array = new Float64Array(rhsCap);
  let rhsLen: number = 0;
  // Tracks whether every boundary vertex in row i's 2-ring is unit-weighted on
  // one single joint (-1 = none yet, >= 0 = that slot, -2 = mixed or non-unit).
  const rowUnitSlot: Int32Array = new Int32Array(n).fill(-1);

  function addRowBoundary(slot: number, delta: number): void {
    if (slotRank[slot] === -1) slotRank[slot] = boundarySlotCount++;
    if (rowBTouched[slot] !== currentRowIndex) {
      rowBTouched[slot] = currentRowIndex;
      rowBUsed[rowBCount++] = slot;
      rowBVal[slot] = delta;
    } else {
      rowBVal[slot] = rowBVal[slot]! + delta;
    }
  }

  function appendRhs(row: number, slot: number, value: number): void {
    if (rhsLen === rhsCap) {
      rhsCap *= 2;
      const nextRow: Int32Array = new Int32Array(rhsCap);
      nextRow.set(rhsRow);
      rhsRow = nextRow;
      const nextSlot: Int32Array = new Int32Array(rhsCap);
      nextSlot.set(rhsSlot);
      rhsSlot = nextSlot;
      const nextVal: Float64Array = new Float64Array(rhsCap);
      nextVal.set(rhsVal);
      rhsVal = nextVal;
    }
    rhsRow[rhsLen] = row;
    rhsSlot[rhsLen] = slot;
    rhsVal[rhsLen] = value;
    ++rhsLen;
  }

  // Gustavson's row accumulator (1978, doi:10.1145/355791.355796)
  // with a Briggs–Torczon sparse set (1993, doi:10.1145/176454.176484).
  // Unlike SciPy e29dcb65 csr_matmat's dense sums, store a row's values
  // alongside its touched columns. A slot is live only if the current
  // prefix points back to its key. This also rejects stale CSR offsets.
  let qUsed: Int32Array = new Int32Array(64);
  let qVals: Float64Array = new Float64Array(qUsed.length);
  let qCount: number = 0;
  function accumulate(col: number, value: number): void {
    const slot: number = colSlot[col]!;
    if (slot < qCount && qUsed[slot] === col) {
      qVals[slot] = qVals[slot]! + value;
      return;
    }
    if (qCount === qUsed.length) {
      const columns: Int32Array = new Int32Array(qCount * 2);
      const values: Float64Array = new Float64Array(columns.length);
      columns.set(qUsed);
      values.set(qVals);
      qUsed = columns;
      qVals = values;
    }
    colSlot[col] = qCount;
    qUsed[qCount] = col;
    qVals[qCount++] = value;
  }

  for (let i: number = 0; i < n; ++i) {
    currentRowIndex = i;
    rowBCount = 0;
    qCount = 0;
    const rowStart: number = csrStarts[i]!;
    const rowEnd: number = csrStarts[i + 1]!;
    for (let p: number = rowStart; p < rowEnd; ++p)
      accumulate(csrCols[p]!, csrVals[p]!);
    for (let p: number = rowStart; p < rowEnd; ++p) {
      const k: number = csrCols[p]!;
      const rk: number = activeOf[k]!;
      const factor: number = csrVals[p]! / mass[rk]!;
      const kEnd: number = csrStarts[rk + 1]!;
      for (let qIdx: number = csrStarts[rk]!; qIdx < kEnd; ++qIdx)
        accumulate(csrCols[qIdx]!, factor * csrVals[qIdx]!);
    }
    for (let idx: number = 0; idx < qCount; ++idx) {
      const j: number = qUsed[idx]!;
      const q: number = qVals[idx]!;
      const position: number = activeOf[j]!;
      if (position >= 0 && position < n) {
        if (position === i) diagonal[i] = q;
        else if (position < i && q !== 0) appendEdge(position, i, q);
        continue;
      }
      if (q === 0) continue;
      const start: number = rows.starts[j]!;
      if (start >= 0) {
        const count: number = rows.counts[j]!;
        const end: number = start + count;
        const unitSlot: number =
          count === 1 && rows.weights[start] === 1 ? rows.slots[start]! : -2;
        const prevUnit: number = rowUnitSlot[i]!;
        if (unitSlot < 0) rowUnitSlot[i] = -2;
        else if (prevUnit === -1) rowUnitSlot[i] = unitSlot;
        else if (prevUnit !== unitSlot) rowUnitSlot[i] = -2;
        for (let d: number = start; d < end; ++d)
          addRowBoundary(rows.slots[d]!, -q * rows.weights[d]!);
        continue;
      }
      const base4: number = 4 * j;
      let unitSlot: number = -1;
      for (let k: number = base4; k < base4 + 4; ++k) {
        const w: number = weights[k]!;
        if (w === 0) continue;
        const slot: number = boneIndices[k]!;
        addRowBoundary(slot, -q * w);
        if (w === 1 && unitSlot === -1) unitSlot = slot;
        else unitSlot = -2;
      }
      const prevUnit: number = rowUnitSlot[i]!;
      if (unitSlot < 0) rowUnitSlot[i] = -2;
      else if (prevUnit === -1) rowUnitSlot[i] = unitSlot;
      else if (prevUnit !== unitSlot) rowUnitSlot[i] = -2;
    }
    for (let b: number = 0; b < rowBCount; ++b) {
      const slot: number = rowBUsed[b]!;
      const val: number = rowBVal[slot]!;
      rowBVal[slot] = 0;
      if (val !== 0) appendRhs(i, slot, val);
    }
  }

  // Decompose the block-diagonal system Q_uu into independent connected
  // components so each component factors only its own subgraph and solves only
  // its non-zero boundary joints.
  const ufParent: Int32Array = new Int32Array(n);
  for (let i: number = 0; i < n; ++i) ufParent[i] = i;
  function findRoot(x: number): number {
    let curr: number = x;
    while (ufParent[curr] !== curr) {
      const grand: number = ufParent[ufParent[curr]!]!;
      ufParent[curr] = grand;
      curr = grand;
    }
    return curr;
  }
  for (let e: number = 0; e < edgeLen; ++e) {
    const ra: number = findRoot(edgeRow[e]!);
    const rb: number = findRoot(edgeCol[e]!);
    if (ra !== rb) ufParent[ra] = rb;
  }

  const rootToComp: Int32Array = new Int32Array(n).fill(-1);
  const compOf: Int32Array = new Int32Array(n);
  const localOf: Int32Array = new Int32Array(n);
  const compCountsTemp: Int32Array = new Int32Array(n);
  let compCount: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const root: number = findRoot(i);
    let cid: number = rootToComp[root]!;
    if (cid === -1) {
      cid = compCount++;
      rootToComp[root] = cid;
    }
    compOf[i] = cid;
    localOf[i] = compCountsTemp[cid]!;
    compCountsTemp[cid] = compCountsTemp[cid]! + 1;
  }

  const compVertexStarts: Int32Array = new Int32Array(compCount + 1);
  let maxCompSize: number = 0;
  for (let cid: number = 0; cid < compCount; ++cid) {
    const sz: number = compCountsTemp[cid]!;
    if (sz > maxCompSize) maxCompSize = sz;
    compVertexStarts[cid + 1] = compVertexStarts[cid]! + sz;
  }
  const compVertices: Int32Array = new Int32Array(n);
  const compDiagPositive: Uint8Array = new Uint8Array(compCount).fill(1);
  const compUnitSlot: Int32Array = new Int32Array(compCount).fill(-1);
  for (let i: number = 0; i < n; ++i) {
    const cid: number = compOf[i]!;
    compVertices[compVertexStarts[cid]! + localOf[i]!] = i;
    if (diagonal[i]! <= 0) compDiagPositive[cid] = 0;
    const uSlot: number = rowUnitSlot[i]!;
    if (uSlot !== -1) {
      const prev: number = compUnitSlot[cid]!;
      if (uSlot < 0) compUnitSlot[cid] = -2;
      else if (prev === -1) compUnitSlot[cid] = uSlot;
      else if (prev !== uSlot) compUnitSlot[cid] = -2;
    }
  }

  // Bucket edges by component (ascending local index preserves row < column).
  const compEdgeCounts: Int32Array = new Int32Array(compCount);
  for (let e: number = 0; e < edgeLen; ++e) {
    const cid: number = compOf[edgeRow[e]!]!;
    compEdgeCounts[cid] = compEdgeCounts[cid]! + 1;
  }
  const compEdgeStarts: Int32Array = new Int32Array(compCount + 1);
  for (let cid: number = 0; cid < compCount; ++cid)
    compEdgeStarts[cid + 1] = compEdgeStarts[cid]! + compEdgeCounts[cid]!;
  const compEdgeCursor: Int32Array = compEdgeCounts;
  compEdgeCursor.set(compEdgeStarts.subarray(0, compCount));
  const compEdgeRow: Int32Array = new Int32Array(edgeLen);
  const compEdgeCol: Int32Array = new Int32Array(edgeLen);
  const compEdgeVal: Float64Array = new Float64Array(edgeLen);
  for (let e: number = 0; e < edgeLen; ++e) {
    const r: number = edgeRow[e]!;
    const cid: number = compOf[r]!;
    const pos: number = compEdgeCursor[cid]!;
    compEdgeCursor[cid] = pos + 1;
    compEdgeRow[pos] = localOf[r]!;
    compEdgeCol[pos] = localOf[edgeCol[e]!]!;
    compEdgeVal[pos] = edgeVal[e]!;
  }

  // Bucket sparse RHS entries by component.
  const compRhsCounts: Int32Array = new Int32Array(compCount);
  for (let k: number = 0; k < rhsLen; ++k) {
    const cid: number = compOf[rhsRow[k]!]!;
    compRhsCounts[cid] = compRhsCounts[cid]! + 1;
  }
  const compRhsStarts: Int32Array = new Int32Array(compCount + 1);
  for (let cid: number = 0; cid < compCount; ++cid)
    compRhsStarts[cid + 1] = compRhsStarts[cid]! + compRhsCounts[cid]!;
  const compRhsCursor: Int32Array = compRhsCounts;
  compRhsCursor.set(compRhsStarts.subarray(0, compCount));
  const compRhsLocal: Int32Array = new Int32Array(rhsLen);
  const compRhsSlot: Int32Array = new Int32Array(rhsLen);
  const compRhsVal: Float64Array = new Float64Array(rhsLen);
  for (let k: number = 0; k < rhsLen; ++k) {
    const r: number = rhsRow[k]!;
    const cid: number = compOf[r]!;
    const pos: number = compRhsCursor[cid]!;
    compRhsCursor[cid] = pos + 1;
    compRhsLocal[pos] = localOf[r]!;
    compRhsSlot[pos] = rhsSlot[k]!;
    compRhsVal[pos] = rhsVal[k]!;
  }

  const empty: Float64Array = new Float64Array(0);
  const rowVals: Float64Array = new Float64Array(paletteCount);
  const rowUsed: Int32Array = new Int32Array(paletteCount);
  const activeSlots: Int32Array = new Int32Array(paletteCount);
  const slotToActive: Int32Array = new Int32Array(paletteCount).fill(-1);
  const rhsBuf: Float64Array = new Float64Array(maxCompSize);
  const slotRhsCounts: Int32Array = new Int32Array(paletteCount);
  const slotRhsStarts: Int32Array = new Int32Array(paletteCount + 1);
  const slotRhsCursor: Int32Array = new Int32Array(paletteCount);
  let slotRhsCap: number = 64;
  let slotRhsLocal: Int32Array = new Int32Array(slotRhsCap);
  let slotRhsVal: Float64Array = new Float64Array(slotRhsCap);
  const stranded: number[] = [];

  /** Leave a whole component without a solution, and its joints to the next. */
  function strand(cid: number, joints: number): void {
    for (
      let idx: number = compVertexStarts[cid]!;
      idx < compVertexStarts[cid +
      1]!;
      ++idx
    )
      stranded.push(missing[compVertices[idx]!]!);
    for (let c: number = 0; c < joints; ++c) slotToActive[activeSlots[c]!] = -1;
  }

  for (let cid: number = 0; cid < compCount; ++cid) {
    const vStart: number = compVertexStarts[cid]!;
    const vEnd: number = compVertexStarts[cid + 1]!;
    const cn: number = vEnd - vStart;
    const rStart: number = compRhsStarts[cid]!;
    const rEnd: number = compRhsStarts[cid + 1]!;

    // Collect this component's active boundary joints in global first-touch order.
    let activeCount: number = 0;
    for (let k: number = rStart; k < rEnd; ++k) {
      const slot: number = compRhsSlot[k]!;
      if (slotToActive[slot] === -1) {
        slotToActive[slot] = activeCount;
        activeSlots[activeCount++] = slot;
      }
    }
    if (activeCount === 0) {
      strand(cid, 0);
      continue;
    }
    for (let a: number = 1; a < activeCount; ++a) {
      const keySlot: number = activeSlots[a]!;
      const keyRank: number = slotRank[keySlot]!;
      let j: number = a - 1;
      while (j >= 0 && slotRank[activeSlots[j]!]! > keyRank) {
        activeSlots[j + 1] = activeSlots[j]!;
        --j;
      }
      activeSlots[j + 1] = keySlot;
    }
    for (let a: number = 0; a < activeCount; ++a)
      slotToActive[activeSlots[a]!] = a;

    // Exact constant-1 biharmonic identity: when every boundary vertex in this
    // component's 2-ring carries unit weight on one single joint, (K + K M^-1 K) 1 = 0
    // yields Q_uu 1_u = -Q_ub 1_b, so every vertex in the component has weight 1.
    if (
      activeCount === 1 &&
      compDiagPositive[cid] === 1 &&
      compUnitSlot[cid] === activeSlots[0]
    ) {
      const singleSlot: number = activeSlots[0]!;
      rowUsed[0] = singleSlot;
      rowVals[singleSlot] = 1;
      for (let idx: number = vStart; idx < vEnd; ++idx) {
        const v: number = missing[compVertices[idx]!]!;
        appendHumanBodyWeightDenseRow(rows, v, rowUsed, 1, rowVals, 1);
      }
      slotToActive[singleSlot] = -1;
      continue;
    }

    if (cn === 1) {
      const gi: number = compVertices[vStart]!;
      const d0: number = diagonal[gi]!;
      if (!(d0 > 0)) {
        strand(cid, activeCount);
        continue;
      }
      for (let k: number = rStart; k < rEnd; ++k) {
        const slot: number = compRhsSlot[k]!;
        rowVals[slot] = compRhsVal[k]! / d0;
      }
      let usedCount: number = 0;
      let sum: number = 0;
      for (let c: number = 0; c < activeCount; ++c) {
        const slot: number = activeSlots[c]!;
        const value: number = rowVals[slot]!;
        if (value <= 0) continue;
        rowUsed[usedCount++] = slot;
        sum += value;
      }
      const v: number = missing[gi]!;
      if (usedCount === 0) stranded.push(v);
      else appendHumanBodyWeightDenseRow(rows, v, rowUsed, usedCount, rowVals, sum);
      for (let c: number = 0; c < activeCount; ++c) {
        const slot: number = activeSlots[c]!;
        rowVals[slot] = 0;
        slotToActive[slot] = -1;
      }
      continue;
    }

    const compDiag: Float64Array = new Float64Array(cn);
    for (let local: number = 0; local < cn; ++local)
      compDiag[local] = diagonal[compVertices[vStart + local]!]!;
    const eStart: number = compEdgeStarts[cid]!;
    const eEnd: number = compEdgeStarts[cid + 1]!;
    const compEdges: NonNullable<
      Parameters<typeof AutoMovieGeometryMath.createQuadraticFactor>[0]["edges"]
    >[number][] = new Array(eEnd - eStart);
    for (let e: number = eStart; e < eEnd; ++e) {
      compEdges[e - eStart] = {
        row: compEdgeRow[e]!,
        column: compEdgeCol[e]!,
        value: compEdgeVal[e]!,
      };
    }

    const factor: IAutoMovieCreateQuadraticFactor.IResult =
      AutoMovieGeometryMath.createQuadraticFactor({
        n: cn,
        m: 0,
        equalities: 0,
        p: compDiag,
        edges: compEdges,
        q: new Float64Array(cn),
        columns: new Int32Array(cn + 1),
        rows: new Int32Array(0),
        values: empty,
        b: empty,
        originalRows: new Int32Array(0),
        signs: empty,
        d: new Float64Array(cn).fill(1),
        e: empty,
        c: 1,
        normq: 0,
        normb: 0,
      });
    const solve: ReturnType<typeof factor.update> = factor.update(empty);
    if (solve === null) {
      strand(cid, activeCount);
      continue;
    }

    // Bucket this component's sparse RHS entries by active joint index.
    const rLen: number = rEnd - rStart;
    if (rLen > slotRhsCap) {
      while (slotRhsCap < rLen) slotRhsCap *= 2;
      slotRhsLocal = new Int32Array(slotRhsCap);
      slotRhsVal = new Float64Array(slotRhsCap);
    }
    for (let c: number = 0; c < activeCount; ++c) slotRhsCounts[c] = 0;
    for (let k: number = rStart; k < rEnd; ++k) {
      const a: number = slotToActive[compRhsSlot[k]!]!;
      slotRhsCounts[a] = slotRhsCounts[a]! + 1;
    }
    slotRhsStarts[0] = 0;
    for (let c: number = 0; c < activeCount; ++c) {
      slotRhsCursor[c] = slotRhsStarts[c]!;
      slotRhsStarts[c + 1] = slotRhsStarts[c]! + slotRhsCounts[c]!;
    }
    for (let k: number = rStart; k < rEnd; ++k) {
      const a: number = slotToActive[compRhsSlot[k]!]!;
      const pos: number = slotRhsCursor[a]!;
      slotRhsCursor[a] = pos + 1;
      slotRhsLocal[pos] = compRhsLocal[k]!;
      slotRhsVal[pos] = compRhsVal[k]!;
    }

    const rhsSlice: Float64Array = rhsBuf.subarray(0, cn);
    const solvedCols: Float64Array[] = new Array<Float64Array>(activeCount);
    for (let c: number = 0; c < activeCount; ++c) {
      const sStart: number = slotRhsStarts[c]!;
      const sEnd: number = slotRhsStarts[c + 1]!;
      for (let k: number = sStart; k < sEnd; ++k)
        rhsSlice[slotRhsLocal[k]!] = slotRhsVal[k]!;
      const result: Float64Array | undefined = solve(rhsSlice);
      for (let k: number = sStart; k < sEnd; ++k)
        rhsSlice[slotRhsLocal[k]!] = 0;
      if (result === undefined) break;
      solvedCols[c] = result;
    }
    if (solvedCols[activeCount - 1] === undefined) {
      strand(cid, activeCount);
      continue;
    }

    for (let local: number = 0; local < cn; ++local) {
      const v: number = missing[compVertices[vStart + local]!]!;
      let usedCount: number = 0;
      let sum: number = 0;
      for (let c: number = 0; c < activeCount; ++c) {
        const value: number = solvedCols[c]![local]!;
        if (value <= 0) continue;
        const slot: number = activeSlots[c]!;
        rowUsed[usedCount++] = slot;
        rowVals[slot] = value;
        sum += value;
      }
      if (usedCount === 0) stranded.push(v);
      else appendHumanBodyWeightDenseRow(rows, v, rowUsed, usedCount, rowVals, sum);
    }

    for (let c: number = 0; c < activeCount; ++c)
      slotToActive[activeSlots[c]!] = -1;
  }
  rows.borrowed = borrowHumanBodyWeightRows(input, stranded);
  if (onSubStage !== undefined) {
    onSubStage({
      stage: "bodyTransfer",
      subStage: "inpaint",
      milliseconds: performance.now() - startTime,
      counts: {
        missingVertices: n,
        activeVertices: activeCount,
        triplets: tripLen,
        csrEntries: csrLen,
        boundaryJoints: boundarySlotCount,
        factorEdges: edgeLen,
        quadraticRowBytes: qUsed.byteLength + qVals.byteLength,
      },
    });
  }
}

import { AutoMovieCoreMath } from "@automovie/core";
import type {
  AutoMovieSkinJoint,
  IAutoMovieCreateQuadraticFactor,
} from "@automovie/interface";

import type { IHumanSkinSlotTables } from "../skin-rig/IHumanSkinSlotTables";
import type { IHumanSkinSubStageProfile } from "../skin-rig/IHumanSkinSubStageProfile";
import { packHumanSkinSlotWeights } from "../skin-rig/packHumanSkinSlotWeights";
import { prepareHumanSkinSlotTables } from "../skin-rig/prepareHumanSkinSlotTables";
import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";
import { appendHumanBodyWeightDenseRow } from "./appendHumanBodyWeightDenseRow";

/**
 * Fill untrusted skin rows with the fixed-boundary minimizer of section 3.2,
 * equations 1 to 6, Abdrashitov et al. 2023, doi:10.1145/3610543.3626180.
 *
 * With positive cotangent stiffness K = -L, Q = K + K M^-1 K. Only the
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
 */
export function inpaintHumanBodyWeights(
  input: IHumanBodyWeightBinding,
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
    paletteIndex,
    denseRows,
    denseRowsCsr,
  }: IHumanBodyWeightBinding = input;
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
    const wb: number = dotC / (2 * area2);
    const wc: number = dotB / (2 * area2);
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
          : (ab * wb + ac * wc) / 4);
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

  // Assemble Q_uu and Q_ub in original first-touch order.
  const diagonal: Float64Array = new Float64Array(n);
  const edges: NonNullable<
    Parameters<typeof AutoMovieCoreMath.createQuadraticFactor>[0]["edges"]
  >[number][] = [];
  const boundary: (Float64Array | undefined)[] = new Array<
    Float64Array | undefined
  >(paletteCount);
  const boundarySlots: number[] = [];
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

  function addBoundary(slot: number, rowIndex: number, delta: number): void {
    let vector: Float64Array | undefined = boundary[slot];
    if (vector === undefined) {
      vector = new Float64Array(n);
      boundary[slot] = vector;
      boundarySlots.push(slot);
    }
    vector[rowIndex] = vector[rowIndex]! + delta;
  }

  for (let i: number = 0; i < n; ++i) {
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
        else if (position < i && q !== 0)
          edges.push({ row: position, column: i, value: q });
        continue;
      }
      if (denseRowsCsr !== undefined) {
        const start: number = denseRowsCsr.starts[j]!;
        if (start >= 0) {
          const end: number = start + denseRowsCsr.counts[j]!;
          for (let d: number = start; d < end; ++d) {
            const w: number = denseRowsCsr.weights[d]!;
            if (w <= 0) continue;
            addBoundary(denseRowsCsr.slots[d]!, i, -q * w);
          }
          continue;
        }
      }
      const denseRow: Map<AutoMovieSkinJoint, number> | undefined =
        denseRows?.get(j);
      if (denseRow !== undefined) {
        for (const [joint, weight] of denseRow) {
          if (weight <= 0) continue;
          const slot: number | undefined = paletteIndex.get(joint);
          if (slot === undefined) continue;
          addBoundary(slot, i, -q * weight);
        }
        continue;
      }
      const base4: number = 4 * j;
      for (let k: number = base4; k < base4 + 4; ++k) {
        const w: number = weights[k]!;
        if (w === 0) continue;
        addBoundary(boneIndices[k]!, i, -q * w);
      }
    }
  }

  const empty: Float64Array = new Float64Array(0);
  const factor: IAutoMovieCreateQuadraticFactor.IResult =
    AutoMovieCoreMath.createQuadraticFactor({
      n,
      m: 0,
      equalities: 0,
      p: diagonal,
      edges,
      q: new Float64Array(n),
      columns: new Int32Array(n + 1),
      rows: new Int32Array(0),
      values: empty,
      b: empty,
      originalRows: new Int32Array(0),
      signs: empty,
      d: new Float64Array(n).fill(1),
      e: empty,
      c: 1,
      normq: 0,
      normb: 0,
    });
  const solve: ReturnType<typeof factor.update> = factor.update(empty);
  if (solve === null)
    throw new Error("Cannot factor the missing body weight rows.");

  const solvedSlots: Int32Array = new Int32Array(boundarySlots.length);
  const solvedCols: Float64Array[] = new Array<Float64Array>(
    boundarySlots.length,
  );
  for (let c: number = 0; c < boundarySlots.length; ++c) {
    const slot: number = boundarySlots[c]!;
    const rhs: Float64Array = boundary[slot]!;
    const result: Float64Array | undefined = solve(rhs);
    if (result === undefined)
      throw new Error(`Body weight inpainting failed for ${palette[slot]}.`);
    solvedSlots[c] = slot;
    solvedCols[c] = result;
    boundary[slot] = undefined;
  }

  const headSlot: number = paletteIndex.get("head") ?? -1;
  let slotTables: IHumanSkinSlotTables | undefined;
  let entrySlots: Int32Array | undefined;
  let entryWeights: Float64Array | undefined;
  let largest: Float64Array | undefined;
  const rowVals: Float64Array = new Float64Array(paletteCount);
  const rowUsed: Int32Array = new Int32Array(paletteCount);

  for (let i: number = 0; i < n; ++i) {
    const v: number = missing[i]!;
    // A destination head share belongs to face binding even when the body
    // query fails. A zero mask must not pick up an adjacent facial share.
    let head: number = 0;
    if (headSlot >= 0)
      for (let k: number = 4 * v; k < 4 * v + 4; ++k)
        if (boneIndices[k] === headSlot) head += weights[k]!;
    if (head >= 1) continue;
    let usedCount: number = 0;
    let sum: number = 0;
    let hasHeadSupport: boolean = false;
    for (let c: number = 0; c < solvedSlots.length; ++c) {
      const value: number = solvedCols[c]![i]!;
      if (value <= 0) continue;
      const slot: number = solvedSlots[c]!;
      if (slot === headSlot) {
        hasHeadSupport = true;
        continue;
      }
      rowUsed[usedCount++] = slot;
      rowVals[slot] = value;
      sum += value;
    }
    if (usedCount === 0) {
      if (!hasHeadSupport)
        throw new Error(`No boundary weight reaches vertex ${v}.`);
      // A head-only boundary provides no body ratios. Keep an existing
      // transition intact. Without a transition the sole supported column
      // gives the constant Dirichlet extension.
      if (head > 0) continue;
      rowUsed[usedCount++] = headSlot;
      rowVals[headSlot] = 1;
      sum = 1;
    } else if (head > 0) {
      // Locked-group normalization (Blender 93044e1, deform.cc,
      // BKE_defvert_normalize_ex). Preserve the solved body ratios on
      // the same remaining simplex as a direct donor match.
      for (let k: number = 0; k < usedCount; ++k) {
        const slot: number = rowUsed[k]!;
        rowVals[slot] = ((1 - head) * rowVals[slot]!) / sum;
      }
      rowUsed[usedCount++] = headSlot;
      rowVals[headSlot] = head;
      sum = 1;
    }
    if (denseRowsCsr !== undefined) {
      appendHumanBodyWeightDenseRow(
        denseRowsCsr,
        v,
        rowUsed,
        usedCount,
        rowVals,
        sum,
      );
      for (let k: number = 0; k < usedCount; ++k) rowVals[rowUsed[k]!] = 0;
      continue;
    }
    if (denseRows !== undefined) {
      const dense: Map<AutoMovieSkinJoint, number> = new Map();
      for (let k: number = 0; k < usedCount; ++k) {
        const slot: number = rowUsed[k]!;
        dense.set(palette[slot]!, rowVals[slot]! / sum);
        rowVals[slot] = 0;
      }
      denseRows.set(v, dense);
      continue;
    }
    packHumanSkinSlotWeights(
      rowVals,
      rowUsed,
      usedCount,
      4,
      slotTables ??= prepareHumanSkinSlotTables(palette, paletteIndex, "hips"),
      largest ??= new Float64Array(5),
      entrySlots ??= new Int32Array(paletteCount),
      entryWeights ??= new Float64Array(paletteCount),
      boneIndices,
      weights,
      4 * v,
    );
  }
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
        boundaryJoints: solvedSlots.length,
        factorEdges: edges.length,
        quadraticRowBytes: qUsed.byteLength + qVals.byteLength,
      },
    });
  }
}

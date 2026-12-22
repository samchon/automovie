import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";

/**
 * Diffuse a scalar carrier fraction over the physical one-ring of mixed
 * rows. Fixed neighbours supply their fraction or -1 when unrelated.
 * An isolated row retains its original fraction.
 */
export function relaxHumanCarrierShares(
  { positions, indices, coincident }: IHumanBodyWeightBinding,
  rowOf: Int32Array,
  boundary: Float64Array,
  values: Float64Array,
): Float64Array {
  // Mean value coordinates reproduce a linear weight ramp on a planar
  // patch even when the two sides have different triangle densities.
  // Each corner contributes tan(angle / 2) to its two outgoing edges.
  // See libigl fef4d6da6a19, include/igl/mvc.cpp:145-150.
  const nRows: number = values.length;
  let edgeCap: number = Math.max(64, nRows * 12);
  let rawDst: Int32Array = new Int32Array(edgeCap);
  let rawSrc: Int32Array = new Int32Array(edgeCap);
  let rawWeight: Float64Array = new Float64Array(edgeCap);
  let edgeCount: number = 0;
  const rowCounts: Int32Array = new Int32Array(nRows);
  const degree: Float64Array = new Float64Array(nRows);
  const fixed: Float64Array = new Float64Array(nRows);

  function connect(i: number, b: number, weight: number): void {
    const j: number = rowOf[b]!;
    if (boundary[b]! < 0 || i === j) return;
    degree[i] = degree[i]! + weight;
    if (j < 0) {
      fixed[i] = fixed[i]! + weight * boundary[b]!;
      return;
    }
    if (edgeCount === edgeCap) {
      edgeCap *= 2;
      const nextDst: Int32Array = new Int32Array(edgeCap);
      nextDst.set(rawDst);
      rawDst = nextDst;
      const nextSrc: Int32Array = new Int32Array(edgeCap);
      nextSrc.set(rawSrc);
      rawSrc = nextSrc;
      const nextWeight: Float64Array = new Float64Array(edgeCap);
      nextWeight.set(rawWeight);
      rawWeight = nextWeight;
    }
    rawDst[edgeCount] = i;
    rawSrc[edgeCount] = j;
    rawWeight[edgeCount] = weight;
    ++edgeCount;
    rowCounts[i] = rowCounts[i]! + 1;
  }

  function processTriangle(
    a: number,
    b: number,
    c: number,
    ia: number,
    ib: number,
    ic: number,
  ): void {
    const a3: number = 3 * a;
    const b3: number = 3 * b;
    const c3: number = 3 * c;
    const ax: number = positions[a3]!;
    const ay: number = positions[a3 + 1]!;
    const az: number = positions[a3 + 2]!;
    const bx: number = positions[b3]!;
    const by: number = positions[b3 + 1]!;
    const bz: number = positions[b3 + 2]!;
    const cx: number = positions[c3]!;
    const cy: number = positions[c3 + 1]!;
    const cz: number = positions[c3 + 2]!;
    const abx: number = bx - ax;
    const aby: number = by - ay;
    const abz: number = bz - az;
    const acx: number = cx - ax;
    const acy: number = cy - ay;
    const acz: number = cz - az;
    const area: number = Math.hypot(
      aby * acz - abz * acy,
      abz * acx - abx * acz,
      abx * acy - aby * acx,
    );
    if (area === 0) return;
    const bcx: number = cx - bx;
    const bcy: number = cy - by;
    const bcz: number = cz - bz;
    const lenAB: number = Math.hypot(abx, aby, abz);
    const lenAC: number = Math.hypot(acx, acy, acz);
    const lenBC: number = Math.hypot(bcx, bcy, bcz);
    if (ia >= 0) {
      const dotA: number = abx * acx + aby * acy + abz * acz;
      const tanA: number =
        dotA < 0 ? (lenAB * lenAC - dotA) / area : area / (lenAB * lenAC + dotA);
      connect(ia, b, tanA / lenAB);
      connect(ia, c, tanA / lenAC);
    }
    if (ib >= 0) {
      const dotB: number = -(bcx * abx + bcy * aby + bcz * abz);
      const tanB: number =
        dotB < 0 ? (lenBC * lenAB - dotB) / area : area / (lenBC * lenAB + dotB);
      connect(ib, c, tanB / lenBC);
      connect(ib, a, tanB / lenAB);
    }
    if (ic >= 0) {
      const dotC: number = acx * bcx + acy * bcy + acz * bcz;
      const tanC: number =
        dotC < 0 ? (lenAC * lenBC - dotC) / area : area / (lenAC * lenBC + dotC);
      connect(ic, a, tanC / lenAC);
      connect(ic, b, tanC / lenBC);
    }
  }

  let identityCoincident: boolean = true;
  for (let v: number = 0; v < coincident.length; ++v) {
    if (coincident[v] !== v) {
      identityCoincident = false;
      break;
    }
  }
  const idxLen: number = indices.length;
  if (identityCoincident) {
    for (let h: number = 0; h < idxLen; h += 3) {
      const a: number = indices[h]!;
      const b: number = indices[h + 1]!;
      const c: number = indices[h + 2]!;
      const ia: number = rowOf[a]!;
      const ib: number = rowOf[b]!;
      const ic: number = rowOf[c]!;
      if (ia < 0 && ib < 0 && ic < 0) continue;
      processTriangle(a, b, c, ia, ib, ic);
    }
  } else {
    for (let h: number = 0; h < idxLen; h += 3) {
      const a: number = coincident[indices[h]!]!;
      const b: number = coincident[indices[h + 1]!]!;
      const c: number = coincident[indices[h + 2]!]!;
      const ia: number = rowOf[a]!;
      const ib: number = rowOf[b]!;
      const ic: number = rowOf[c]!;
      if (ia < 0 && ib < 0 && ic < 0) continue;
      processTriangle(a, b, c, ia, ib, ic);
    }
  }

  // Bucket directed edges into row-major CSR preserving exact per-row addition
  // order so each Jacobi pass accumulates in a register with zero scatter writes.
  const rowStarts: Int32Array = new Int32Array(nRows + 1);
  for (let i: number = 0; i < nRows; ++i)
    rowStarts[i + 1] = rowStarts[i]! + rowCounts[i]!;
  const cursor: Int32Array = rowCounts;
  cursor.set(rowStarts.subarray(0, nRows));
  const csrSrc: Int32Array = new Int32Array(edgeCount);
  const csrWeight: Float64Array = new Float64Array(edgeCount);
  for (let k: number = 0; k < edgeCount; ++k) {
    const i: number = rawDst[k]!;
    const pos: number = cursor[i]!;
    cursor[i] = pos + 1;
    csrSrc[pos] = rawSrc[k]!;
    csrWeight[pos] = rawWeight[k]!;
  }

  let cur: Float64Array = values;
  let next: Float64Array = new Float64Array(nRows);
  for (let pass: number = 0; pass < 64; ++pass) {
    for (let i: number = 0; i < nRows; ++i) {
      const d: number = degree[i]!;
      if (d <= 0) {
        next[i] = cur[i]!;
        continue;
      }
      let s: number = fixed[i]!;
      const end: number = rowStarts[i + 1]!;
      for (let k: number = rowStarts[i]!; k < end; ++k)
        s += csrWeight[k]! * cur[csrSrc[k]!]!;
      next[i] = (cur[i]! + s / d) / 2;
    }
    const swap: Float64Array = cur;
    cur = next;
    next = swap;
  }
  return degree;
}

import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import { orderKktPattern } from "../quadratic-program/orderKktPattern";
import { createQuadraticFactor } from "../quadratic-program/quadraticProgram/createQuadraticFactor";

/**
 * Solve the heat of a cover for each bone.
 *
 * With no constraint rows the sparse factor is the screened Laplacian
 * itself. Its factors serve every bone; multi-bone solves sweep blocks of 8
 * right-hand sides together over the single sparse `L` factor.
 *
 * A row is met when it misses by no more than the solve was asked for and what binary64 rounds in
 * it. The second part follows the size of the terms, which a thin triangle makes large.
 *
 * @reference [Clarabel.rs](https://github.com/oxfordcontrol/Clarabel.rs): a sparse factor and what a solve may miss by
 * @reference Higham, Accuracy and Stability of Numerical Algorithms, 2nd edition, 2002, section 3.1:
 *   the rounding of a sum of `k` products is at most `k u` of the sum of their sizes, to first order.
 */
export function solveCoverHeat(
  diagonal: Float64Array,
  edges: readonly IQuadraticEdge[],
  loads: readonly Float64Array[],
): Float64Array[] {
  const n: number = diagonal.length;
  const loadCount: number = loads.length;
  if (loadCount === 0) return [];

  const terms: Uint32Array = new Uint32Array(n).fill(1);
  for (let e: number = 0; e < edges.length; ++e) {
    const edge: IQuadraticEdge = edges[e]!;
    ++terms[edge.row]!;
    ++terms[edge.column]!;
  }

  // Multi-RHS block-8 sparse LDL^T fast path: reads `li`/`lx` once per 8 bones
  // and verifies the exact Higham rowwise residual gate; falls back to
  // `createQuadraticFactor` only for near-singular pivots or stalled columns.
  if (loadCount >= 4 && n >= 16) {
    const fast: Float64Array[] | null = solveBlockLdlt(diagonal, edges, loads, terms);
    if (fast !== null) return fast;
  }

  return solveFallback(diagonal, edges, loads, terms);
}

interface ISparseLdlt {
  readonly order: Int32Array;
  readonly lp: Int32Array;
  readonly li: Int32Array;
  readonly lx: Float64Array;
  readonly dInv: Float64Array;
}

function factorSparseLdlt(
  diagonal: Float64Array,
  edges: readonly IQuadraticEdge[],
): ISparseLdlt | null {
  const n: number = diagonal.length;
  const empty: Float64Array = new Float64Array(0);
  const order: Int32Array = orderKktPattern({
    n, m: 0, equalities: 0, p: diagonal, edges, q: new Float64Array(n),
    columns: new Int32Array(n + 1), rows: new Int32Array(0), values: empty,
    originalRows: new Int32Array(0), signs: empty, b: empty,
    d: new Float64Array(n).fill(1), e: empty, c: 1, normq: 0, normb: 0,
  });
  const inverse: Int32Array = new Int32Array(n);
  for (let i: number = 0; i < n; ++i) inverse[order[i]!] = i;

  const diagPerm: Float64Array = new Float64Array(n);
  let maxDiag: number = 0;
  for (let col: number = 0; col < n; ++col) {
    const v: number = diagonal[order[col]!]!;
    diagPerm[col] = v;
    const av: number = Math.abs(v);
    if (av > maxDiag) maxDiag = av;
  }
  if (!(maxDiag > 0) || !Number.isFinite(maxDiag)) return null;

  const edgeCount: number = edges.length;
  const counts: Int32Array = new Int32Array(n);
  for (let e: number = 0; e < edgeCount; ++e) {
    const edge: IQuadraticEdge = edges[e]!;
    const a: number = inverse[edge.row]!;
    const b: number = inverse[edge.column]!;
    if (a === b) {
      diagPerm[a]! += edge.value;
    } else {
      counts[a > b ? a : b]! += 1;
    }
  }
  const ap: Int32Array = new Int32Array(n + 1);
  let upperTotal: number = 0;
  for (let col: number = 0; col < n; ++col) {
    ap[col] = upperTotal;
    upperTotal += counts[col]!;
  }
  ap[n] = upperTotal;
  const cursor: Int32Array = ap.slice(0, n);
  const ai: Int32Array = new Int32Array(upperTotal);
  const av: Float64Array = new Float64Array(upperTotal);
  for (let e: number = 0; e < edgeCount; ++e) {
    const edge: IQuadraticEdge = edges[e]!;
    const a: number = inverse[edge.row]!;
    const b: number = inverse[edge.column]!;
    if (a === b) continue;
    const col: number = a > b ? a : b;
    const row: number = a > b ? b : a;
    const slot: number = cursor[col]++;
    ai[slot] = row;
    av[slot] = edge.value;
  }

  // Elimination tree and exact symbolic column counts of L.
  const parent: Int32Array = new Int32Array(n).fill(-1);
  const marks: Int32Array = new Int32Array(n).fill(-1);
  const lNz: Int32Array = new Int32Array(n);
  for (let col: number = 0; col < n; ++col) {
    marks[col] = col;
    const end: number = ap[col + 1]!;
    for (let p: number = ap[col]!; p < end; ++p) {
      let row: number = ai[p]!;
      while (marks[row] !== col) {
        if (parent[row] === -1) parent[row] = col;
        lNz[row]! += 1;
        marks[row] = col;
        row = parent[row]!;
      }
    }
  }
  const lp: Int32Array = new Int32Array(n + 1);
  let fill: number = 0;
  for (let col: number = 0; col < n; ++col) {
    fill += lNz[col]!;
    if (fill > 0x7fffffff) return null;
    lp[col + 1] = fill;
  }

  // Numeric QDLDL factorization (Davis 2005).
  const li: Int32Array = new Int32Array(fill);
  const lx: Float64Array = new Float64Array(fill);
  const dInv: Float64Array = new Float64Array(n);
  const y: Float64Array = new Float64Array(n);
  const next: Int32Array = lp.slice(0, n);
  const pattern: Int32Array = new Int32Array(n);
  const path: Int32Array = new Int32Array(n);
  marks.fill(-1);
  const pivotFloor: number = 1e-14 * maxDiag;
  for (let k: number = 0; k < n; ++k) {
    let top: number = n;
    marks[k] = k;
    let dk: number = diagPerm[k]!;
    const end: number = ap[k + 1]!;
    for (let p: number = ap[k]!; p < end; ++p) {
      const row: number = ai[p]!;
      y[row]! += av[p]!;
      let r: number = row;
      let pathLen: number = 0;
      while (marks[r] !== k) {
        path[pathLen++] = r;
        marks[r] = k;
        r = parent[r]!;
      }
      while (pathLen !== 0) pattern[--top] = path[--pathLen]!;
    }
    for (let idx: number = top; idx < n; ++idx) {
      const i: number = pattern[idx]!;
      const yi: number = y[i]!;
      y[i] = 0;
      const endI: number = next[i]!;
      for (let p: number = lp[i]!; p < endI; ++p) {
        y[li[p]!]! -= lx[p]! * yi;
      }
      const lki: number = yi * dInv[i]!;
      dk -= lki * yi;
      li[endI] = k;
      lx[endI] = lki;
      next[i] = endI + 1;
    }
    if (!(Math.abs(dk) > pivotFloor) || !Number.isFinite(dk)) return null;
    dInv[k] = 1 / dk;
  }
  return { order, lp, li, lx, dInv };
}

function solveSingleLdlt(
  factor: ISparseLdlt,
  rhs: Float64Array,
  work: Float64Array,
  out: Float64Array,
): void {
  const { order, lp, li, lx, dInv } = factor;
  const n: number = order.length;
  for (let i: number = 0; i < n; ++i) work[i] = rhs[order[i]!]!;
  for (let j: number = 0; j < n; ++j) {
    const yj: number = work[j]!;
    if (yj === 0) continue;
    const end: number = lp[j + 1]!;
    for (let p: number = lp[j]!; p < end; ++p) work[li[p]!]! -= lx[p]! * yj;
  }
  for (let j: number = 0; j < n; ++j) work[j]! *= dInv[j]!;
  for (let j: number = n - 1; j >= 0; --j) {
    let zj: number = work[j]!;
    const end: number = lp[j + 1]!;
    for (let p: number = lp[j]!; p < end; ++p) zj -= lx[p]! * work[li[p]!]!;
    work[j] = zj;
  }
  for (let i: number = 0; i < n; ++i) out[order[i]!] = work[i]!;
}

function solveBlockLdlt(
  diagonal: Float64Array,
  edges: readonly IQuadraticEdge[],
  loads: readonly Float64Array[],
  terms: Uint32Array,
): Float64Array[] | null {
  const factor: ISparseLdlt | null = factorSparseLdlt(diagonal, edges);
  if (factor === null) return null;
  const { order, lp, li, lx, dInv } = factor;
  const n: number = diagonal.length;
  const loadCount: number = loads.length;
  const results: Float64Array[] = new Array<Float64Array>(loadCount);
  const blockBuf: Float64Array = new Float64Array(8 * n);
  const residual: Float64Array = new Float64Array(n);
  const sizes: Float64Array = new Float64Array(n);
  const refineWork: Float64Array = new Float64Array(n);
  const delta: Float64Array = new Float64Array(n);
  const fallbackIndices: number[] = [];

  for (let base: number = 0; base < loadCount; base += 8) {
    const width: number = Math.min(8, loadCount - base);
    if (width === 8) {
      const b0 = loads[base]!, b1 = loads[base + 1]!, b2 = loads[base + 2]!, b3 = loads[base + 3]!;
      const b4 = loads[base + 4]!, b5 = loads[base + 5]!, b6 = loads[base + 6]!, b7 = loads[base + 7]!;
      for (let i: number = 0; i < n; ++i) {
        const o: number = order[i]!;
        const r: number = i * 8;
        blockBuf[r] = b0[o]!; blockBuf[r + 1] = b1[o]!;
        blockBuf[r + 2] = b2[o]!; blockBuf[r + 3] = b3[o]!;
        blockBuf[r + 4] = b4[o]!; blockBuf[r + 5] = b5[o]!;
        blockBuf[r + 6] = b6[o]!; blockBuf[r + 7] = b7[o]!;
      }
      // Forward solve L Y = P B over 8 columns at once.
      for (let j: number = 0; j < n; ++j) {
        const bj: number = j * 8;
        const y0: number = blockBuf[bj]!, y1: number = blockBuf[bj + 1]!;
        const y2: number = blockBuf[bj + 2]!, y3: number = blockBuf[bj + 3]!;
        const y4: number = blockBuf[bj + 4]!, y5: number = blockBuf[bj + 5]!;
        const y6: number = blockBuf[bj + 6]!, y7: number = blockBuf[bj + 7]!;
        const end: number = lp[j + 1]!;
        for (let p: number = lp[j]!; p < end; ++p) {
          const l: number = lx[p]!;
          const r: number = li[p]! * 8;
          blockBuf[r]! -= l * y0; blockBuf[r + 1]! -= l * y1;
          blockBuf[r + 2]! -= l * y2; blockBuf[r + 3]! -= l * y3;
          blockBuf[r + 4]! -= l * y4; blockBuf[r + 5]! -= l * y5;
          blockBuf[r + 6]! -= l * y6; blockBuf[r + 7]! -= l * y7;
        }
      }
      // Diagonal scaling D^-1 Y.
      for (let j: number = 0; j < n; ++j) {
        const d: number = dInv[j]!;
        const bj: number = j * 8;
        blockBuf[bj]! *= d; blockBuf[bj + 1]! *= d;
        blockBuf[bj + 2]! *= d; blockBuf[bj + 3]! *= d;
        blockBuf[bj + 4]! *= d; blockBuf[bj + 5]! *= d;
        blockBuf[bj + 6]! *= d; blockBuf[bj + 7]! *= d;
      }
      // Backward solve L^T Z = Y over 8 columns at once.
      for (let j: number = n - 1; j >= 0; --j) {
        const bj: number = j * 8;
        let z0: number = blockBuf[bj]!, z1: number = blockBuf[bj + 1]!;
        let z2: number = blockBuf[bj + 2]!, z3: number = blockBuf[bj + 3]!;
        let z4: number = blockBuf[bj + 4]!, z5: number = blockBuf[bj + 5]!;
        let z6: number = blockBuf[bj + 6]!, z7: number = blockBuf[bj + 7]!;
        const end: number = lp[j + 1]!;
        for (let p: number = lp[j]!; p < end; ++p) {
          const l: number = lx[p]!;
          const r: number = li[p]! * 8;
          z0 -= l * blockBuf[r]!; z1 -= l * blockBuf[r + 1]!;
          z2 -= l * blockBuf[r + 2]!; z3 -= l * blockBuf[r + 3]!;
          z4 -= l * blockBuf[r + 4]!; z5 -= l * blockBuf[r + 5]!;
          z6 -= l * blockBuf[r + 6]!; z7 -= l * blockBuf[r + 7]!;
        }
        blockBuf[bj] = z0; blockBuf[bj + 1] = z1;
        blockBuf[bj + 2] = z2; blockBuf[bj + 3] = z3;
        blockBuf[bj + 4] = z4; blockBuf[bj + 5] = z5;
        blockBuf[bj + 6] = z6; blockBuf[bj + 7] = z7;
      }
      for (let c: number = 0; c < 8; ++c) results[base + c] = new Float64Array(n);
      const r0 = results[base]!, r1 = results[base + 1]!, r2 = results[base + 2]!, r3 = results[base + 3]!;
      const r4 = results[base + 4]!, r5 = results[base + 5]!, r6 = results[base + 6]!, r7 = results[base + 7]!;
      for (let i: number = 0; i < n; ++i) {
        const o: number = order[i]!;
        const r: number = i * 8;
        r0[o] = blockBuf[r]!; r1[o] = blockBuf[r + 1]!;
        r2[o] = blockBuf[r + 2]!; r3[o] = blockBuf[r + 3]!;
        r4[o] = blockBuf[r + 4]!; r5[o] = blockBuf[r + 5]!;
        r6[o] = blockBuf[r + 6]!; r7[o] = blockBuf[r + 7]!;
      }
    } else {
      for (let c: number = 0; c < width; ++c) {
        const out: Float64Array = new Float64Array(n);
        solveSingleLdlt(factor, loads[base + c]!, refineWork, out);
        results[base + c] = out;
      }
    }

    for (let c: number = 0; c < width; ++c) {
      const idx: number = base + c;
      const rhs: Float64Array = loads[idx]!;
      const sol: Float64Array = results[idx]!;
      let ok: boolean = verifyResidual(diagonal, edges, rhs, sol, residual, sizes, terms);
      for (let pass: number = 0; !ok && pass < 4; ++pass) {
        // `residual` currently holds A*sol - rhs; negate to solve A*delta = rhs - A*sol.
        for (let i: number = 0; i < n; ++i) residual[i] = -residual[i]!;
        solveSingleLdlt(factor, residual, refineWork, delta);
        for (let i: number = 0; i < n; ++i) sol[i]! += delta[i]!;
        ok = verifyResidual(diagonal, edges, rhs, sol, residual, sizes, terms);
      }
      if (!ok) fallbackIndices.push(idx);
    }
  }

  if (fallbackIndices.length > 0) {
    const subsetLoads: Float64Array[] = fallbackIndices.map((idx) => loads[idx]!);
    const fixed: Float64Array[] = solveFallback(diagonal, edges, subsetLoads, terms);
    for (let k: number = 0; k < fallbackIndices.length; ++k)
      results[fallbackIndices[k]!] = fixed[k]!;
  }
  return results;
}

function verifyResidual(
  diagonal: Float64Array,
  edges: readonly IQuadraticEdge[],
  rhs: Float64Array,
  solution: Float64Array,
  residual: Float64Array,
  sizes: Float64Array,
  terms: Uint32Array,
): boolean {
  const n: number = diagonal.length;
  let norm: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const r: number = rhs[i]!;
    const ar: number = Math.abs(r);
    if (ar > norm) norm = ar;
    const d: number = diagonal[i]! * solution[i]!;
    residual[i] = d - r;
    sizes[i] = Math.abs(d) + ar;
  }
  for (let e: number = 0; e < edges.length; ++e) {
    const { row, column, value } = edges[e]!;
    const a: number = value * solution[column]!;
    const b: number = value * solution[row]!;
    residual[row]! += a;
    residual[column]! += b;
    sizes[row]! += Math.abs(a);
    sizes[column]! += Math.abs(b);
  }
  const asked: number = 1e-12 + 1e-13 * norm;
  for (let i: number = 0; i < n; ++i) {
    const limit: number = asked + (terms[i]! + 2) * Number.EPSILON * sizes[i]!;
    if (!(Math.abs(residual[i]!) <= limit)) return false;
  }
  return true;
}

function solveFallback(
  diagonal: Float64Array,
  edges: readonly IQuadraticEdge[],
  loads: readonly Float64Array[],
  terms: Uint32Array,
): Float64Array[] {
  const n: number = diagonal.length;
  const empty: Float64Array = new Float64Array(0);
  const solve = createQuadraticFactor({
    n, m: 0, equalities: 0, p: diagonal, edges, q: new Float64Array(n),
    columns: new Int32Array(n + 1), rows: new Int32Array(0), values: empty,
    originalRows: new Int32Array(0), signs: empty, b: empty,
    d: new Float64Array(n).fill(1), e: empty, c: 1, normq: 0, normb: 0,
  }).update(empty);
  if (!solve) throw new RangeError("Cannot factor the cover heat system");
  const residual: Float64Array = new Float64Array(n);
  const sizes: Float64Array = new Float64Array(n);
  return loads.map((rhs: Float64Array): Float64Array => {
    const solution = solve(rhs);
    if (!solution) throw new RangeError("Cannot solve for cover influences");
    let norm: number = 0;
    for (let i: number = 0; i < n; ++i) {
      norm = Math.max(norm, Math.abs(rhs[i]!));
      residual[i] = diagonal[i]! * solution[i]! - rhs[i]!;
      sizes[i] = Math.abs(diagonal[i]! * solution[i]!) + Math.abs(rhs[i]!);
    }
    for (const { row, column, value } of edges) {
      residual[row]! += value * solution[column]!;
      residual[column]! += value * solution[row]!;
      sizes[row]! += Math.abs(value * solution[column]!);
      sizes[column]! += Math.abs(value * solution[row]!);
    }
    // Check the original system before clipping.
    const asked: number = 1e-12 + 1e-13 * norm;
    for (let i: number = 0; i < n; ++i) {
      // The solver rounds this row as it measures it, this check rounds it again, each by one more for
      // the load, and the answer itself is rounded once. A unit roundoff is half an epsilon.
      const value: number = residual[i]!;
      const limit: number = asked + (terms[i]! + 2) * Number.EPSILON * sizes[i]!;
      if (!(Math.abs(value) <= limit))
        throw new RangeError(`Cover heat residual ${value} exceeds ${limit}`);
    }
    return solution;
  });
}

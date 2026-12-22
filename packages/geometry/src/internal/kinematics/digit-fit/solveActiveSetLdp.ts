import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import type { IIncrementalLdlFactor } from "../../dense-linear-algebra/IIncrementalLdlFactor";
import type { IActiveSetLdpResult } from "./IActiveSetLdpResult";

const PRIMAL_TOL: number = 1e-11;
const DUAL_TOL: number = 1e-12;

/**
 * Solve the strictly convex active-set inequality QP subproblem
 * `min_h 0.5 (h - hUnc)^T (L L^T) (h - hUnc)` subject to `C_free h + c <= 0`
 * (or, when `softSlack > 0`, the exact penalized trust-region subproblem
 * `min_{u, s >= 0} 0.5 ||u||^2 + 0.5 / softSlack * ||s||^2` s.t. `v_i^T u - s_i <= d_i`
 * with unnormalized `v_i = L^-1 C_{i,free}^T`, `d_i = -(c_i + C_{i,free} hUnc)`,
 * and DAQP soft diagonal `rho = softSlack` so every pivot satisfies
 * `D[k] >= softSlack`) by running DAQP dual active-set pivoting over a
 * caller-owned incremental `L D L^T` factorization (`prepareIncrementalLdl`).
 *
 * Returns in O(q m) with zero pivots whenever `hUnc` already satisfies all
 * linearized inequalities. Each active-set add/drop runs in O(k^2) via DAQP
 * forward substitution + pivot refinement and Gill (1974) Algorithm C1
 * downdate without refactoring the full working set.
 *
 * Source: `darnstrom/daqp@23adf78c95` (MIT),
 * `src/daqp.c:1-180`, `src/factorization.c:19-159`,
 * `src/auxiliary.c:477-545,810-852`.
 */
export function solveActiveSetLdp(
  m: number,
  choleskyLower: Float64Array,
  hUnc: readonly number[],
  C: readonly (readonly number[])[],
  free: readonly number[],
  c: readonly number[],
  ldl: IIncrementalLdlFactor,
  maxPivots?: number,
  softSlack: number = 0,
  scratchFloat?: Float64Array,
  scratchFlags?: Uint8Array,
): IActiveSetLdpResult {
  const q: number = c.length;
  if (q === 0 || m === 0)
    return { status: "optimal", h: hUnc.slice(), active: [], pivots: 0 };
  const isSoft: boolean = softSlack > 0;

  // Fast O(q m) feasibility check at unconstrained step hUnc. Only allocate the
  // full active-set workspace when caller scratch is absent AND a constraint is
  // actually violated.
  const workLen: number = m + q + 1;
  const neededFloat: number = 2 * q + 2 * m + 3 * workLen + q * m;
  const scratch: Float64Array | null =
    scratchFloat !== undefined && scratchFloat.length >= neededFloat
      ? scratchFloat
      : null;
  const rhs: Float64Array =
    scratch !== null ? scratch.subarray(0, q) : new Float64Array(q);
  let anyViolated: boolean = false;
  for (let i: number = 0; i < q; ++i) {
    const row: readonly number[] = C[i]!;
    let dot: number = 0;
    for (let p: number = 0; p < m; ++p) dot += row[free[p]!]! * hUnc[p]!;
    const margin: number = -(c[i]! + dot);
    // Detects own arithmetic overflow.
    if (overflowsBinary64(margin))
      return { status: "infeasible", pivots: 0 };
    rhs[i] = margin;
    if (margin < -PRIMAL_TOL) anyViolated = true;
  }
  if (!anyViolated)
    return { status: "optimal", h: hUnc.slice(), active: [], pivots: 0 };

  // Transform rows v_i = L^-1 C_{i,free}^T into one contiguous row-major
  // Float64Array(q * m). In hard mode normalize each row to unit length; in
  // soft mode keep unnormalized v_i with DAQP diagonal slack rho = softSlack
  // so (V_W V_W^T + softSlack * I) has every pivot >= softSlack.
  const slab: Float64Array =
    scratch !== null ? scratch : new Float64Array(neededFloat);
  const dNorm: Float64Array = slab.subarray(q, 2 * q);
  const u: Float64Array = slab.subarray(2 * q, 2 * q + m);
  const deltaH: Float64Array = slab.subarray(2 * q + m, 2 * q + 2 * m);
  const negD: Float64Array = slab.subarray(
    2 * q + 2 * m,
    2 * q + 2 * m + workLen,
  );
  const lamStarBuf: Float64Array = slab.subarray(
    2 * q + 2 * m + workLen,
    2 * q + 2 * m + 2 * workLen,
  );
  const pBuf: Float64Array = slab.subarray(
    2 * q + 2 * m + 2 * workLen,
    2 * q + 2 * m + 3 * workLen,
  );
  const rowsM: Float64Array = slab.subarray(
    2 * q + 2 * m + 3 * workLen,
    neededFloat,
  );
  let flags: Uint8Array;
  if (scratchFlags !== undefined && scratchFlags.length >= 2 * q) {
    flags = scratchFlags;
    flags.fill(0, 0, 2 * q);
  } else {
    flags = new Uint8Array(2 * q);
  }
  const usable: Uint8Array = flags.subarray(0, q);
  const inWs: Uint8Array = flags.subarray(q, 2 * q);
  let mostViolated: number = -1;
  let worstD: number = -PRIMAL_TOL;

  for (let i: number = 0; i < q; ++i) {
    const row: readonly number[] = C[i]!;
    const rowBase: number = i * m;
    for (let r: number = 0; r < m; ++r) {
      let s: number = row[free[r]!]!;
      const offR: number = r * m;
      for (let k: number = 0; k < r; ++k)
        s -= choleskyLower[offR + k]! * rowsM[rowBase + k]!;
      const val: number = s / choleskyLower[offR + r]!;
      // Detects own arithmetic overflow.
      if (overflowsBinary64(val))
        return { status: "infeasible", pivots: 0 };
      rowsM[rowBase + r] = val;
    }
    let normSq: number = 0;
    for (let r: number = 0; r < m; ++r) {
      const vr: number = rowsM[rowBase + r]!;
      normSq += vr * vr;
    }
    // Detects own arithmetic overflow.
    if (overflowsBinary64(normSq))
      return { status: "infeasible", pivots: 0 };
    if (normSq === 0) {
      if (!isSoft && rhs[i]! < -PRIMAL_TOL)
        return { status: "infeasible", pivots: 0 };
      continue;
    }
    let di: number;
    if (isSoft) {
      di = rhs[i]!;
    } else {
      const norm: number = Math.sqrt(normSq);
      for (let r: number = 0; r < m; ++r)
        rowsM[rowBase + r] = rowsM[rowBase + r]! / norm;
      di = rhs[i]! / norm;
    }
    dNorm[i] = di;
    usable[i] = 1;
    if (di < worstD) {
      worstD = di;
      mostViolated = i;
    }
  }

  if (mostViolated < 0)
    return { status: "optimal", h: hUnc.slice(), active: [], pivots: 0 };

  const limit: number = maxPivots ?? Math.max(32, 4 * (m + q));
  ldl.reset();
  const ws: number[] = [mostViolated];
  const lam: number[] = [0];
  inWs[mostViolated] = 1;
  ldl.addRow(rowsM.subarray(mostViolated * m, (mostViolated + 1) * m), softSlack);

  let pivots: number = 0;
  while (pivots < limit) {
    ++pivots;
    const k: number = ws.length;
    if (ldl.singularIndex === -1) {
      if (k === 0) {
        u.fill(0);
      } else {
        const rhsView: Float64Array = negD.subarray(0, k);
        for (let j: number = 0; j < k; ++j) rhsView[j] = -dNorm[ws[j]!]!;
        const lamStar: Float64Array | null = ldl.solve(
          rhsView,
          lamStarBuf.subarray(0, k),
        );
        if (lamStar === null) return { status: "infeasible", pivots };

        // Check dual feasibility (lamStar >= 0 for upper bounds M u <= d).
        let blocking: number = -1;
        let alpha: number = Infinity;
        for (let j: number = 0; j < k; ++j) {
          const ls: number = lamStar[j]!;
          if (ls < -DUAL_TOL) {
            const denom: number = lam[j]! - ls;
            const stepAlpha: number = denom > 0 ? lam[j]! / denom : 0;
            if (stepAlpha < alpha) {
              alpha = stepAlpha;
              blocking = j;
            }
          }
        }
        if (blocking >= 0) {
          for (let j: number = 0; j < k; ++j)
            lam[j] = lam[j]! + alpha * (lamStar[j]! - lam[j]!);
          inWs[ws[blocking]!] = 0;
          ldl.removeRow(blocking);
          ws.splice(blocking, 1);
          lam.splice(blocking, 1);
          continue;
        }

        for (let j: number = 0; j < k; ++j)
          lam[j] = lamStar[j]! > 0 ? lamStar[j]! : 0;

        // Compute primal u = -M_W^T lam.
        u.fill(0);
        for (let j: number = 0; j < k; ++j) {
          const lj: number = lam[j]!;
          const rowBase: number = ws[j]! * m;
          for (let r: number = 0; r < m; ++r)
            u[r] = u[r]! - lj * rowsM[rowBase + r]!;
        }
      }

      // Check primal feasibility over inactive rows: M_i u <= d_i.
      let addIdx: number = -1;
      let maxViol: number = PRIMAL_TOL;
      for (let i: number = 0; i < q; ++i) {
        if (usable[i] === 0 || inWs[i] === 1) continue;
        const rowBase: number = i * m;
        let dot: number = 0;
        for (let r: number = 0; r < m; ++r) dot += rowsM[rowBase + r]! * u[r]!;
        const viol: number = dot - dNorm[i]!;
        if (viol > maxViol) {
          maxViol = viol;
          addIdx = i;
        }
      }

      if (addIdx < 0) {
        // All KKT conditions satisfied: recover h = hUnc + L^-T u.
        for (let r: number = m - 1; r >= 0; --r) {
          let s: number = u[r]!;
          for (let col: number = r + 1; col < m; ++col)
            s -= choleskyLower[col * m + r]! * deltaH[col]!;
          deltaH[r] = s / choleskyLower[r * m + r]!;
        }
        const h: number[] = new Array<number>(m);
        for (let r: number = 0; r < m; ++r) h[r] = hUnc[r]! + deltaH[r]!;
        return { status: "optimal", h, active: ws.slice(), pivots };
      }

      inWs[addIdx] = 1;
      ws.push(addIdx);
      lam.push(0);
      ldl.addRow(rowsM.subarray(addIdx * m, (addIdx + 1) * m), softSlack);
    } else {
      // Singular working set: move along nullspace direction p (p[s] = +1)
      // until an earlier active multiplier drops to zero; if none blocks,
      // the dual is unbounded and the linearized inequalities are infeasible.
      const s: number = ldl.singularIndex;
      const p: Float64Array | null = ldl.singularDirection(
        pBuf.subarray(0, s + 1),
      );
      if (p === null) return { status: "infeasible", pivots };

      let blocking: number = -1;
      let alpha: number = Infinity;
      for (let j: number = 0; j < s; ++j) {
        const pj: number = p[j]!;
        if (pj < -DUAL_TOL) {
          const stepAlpha: number = -lam[j]! / pj;
          if (stepAlpha < alpha) {
            alpha = stepAlpha;
            blocking = j;
          }
        }
      }
      if (blocking < 0) return { status: "infeasible", pivots };

      for (let j: number = 0; j <= s; ++j) lam[j] = lam[j]! + alpha * p[j]!;
      inWs[ws[blocking]!] = 0;
      ldl.removeRow(blocking);
      ws.splice(blocking, 1);
      lam.splice(blocking, 1);
    }
  }

  return { status: "infeasible", pivots };
}

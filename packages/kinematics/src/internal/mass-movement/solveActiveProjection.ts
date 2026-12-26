import {
  AutoMovieGeometryDenseLinearAlgebraOperations as Dense,
  AutoMovieGeometryMath,
  type AutoMovieGeometrySparseQuadratic as Quadratic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IActiveProjectionState } from "./IActiveProjectionState";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedProjection } from "./IBoundedProjection";
import type { IBoundedSystem } from "./IBoundedSystem";
import type { ILevelPoint } from "./ILevelPoint";

/** Maximum number of columns eligible for the dense active-basis warm start. */
const MAX_ACTIVE_COLS: number = 128;

/** Maximum active row basis size eligible for the dense Gram factorization. */
const MAX_ACTIVE_BASIS: number = 64;

/**
 * Attempt one deterministic active-basis warm-start solve for a repeated same-topology
 * bounded-support projection, verified by all five KKT optimality certificates:
 *
 * 1. Full primal feasibility across all original rows + exact unscaled 6D wrench equilibrium.
 * 2. Strict dual signs (`y_i >= 0` for upper-active, `y_i <= 0` for lower-active).
 * 3. KKT stationarity (`H x + c + A^T y = 0`) across every column.
 * 4. Complementarity on every active inequality row.
 * 5. Primal/dual objective and distance enclosure within tolerance outside borderline bands.
 *
 * Uses rank-revealing 2-pass Modified Gram-Schmidt basis extraction and exact nullspace
 * projection so force-nullspace degeneracy (`H = diag(1, 1, 0, ...)`) is handled without
 * adding any regularizer to the physical QP. Returns `null` on rank loss, active-side
 * change, borderline distance, dimension limit, or any failed check so the caller falls
 * back deterministically to Clarabel.
 */
export function solveActiveProjection(
  question: IBearingQuestion,
  line: ILevelPoint,
  about: Vector,
  length: number,
  targetX: number,
  targetZ: number,
  system: IBoundedSystem,
  matrix: Quadratic.IMatrix,
  state: IActiveProjectionState,
): {
  readonly result: IBoundedProjection;
  readonly nextState: IActiveProjectionState;
} | null {
  const n: number = matrix.columns;
  if (n < 2 || n > MAX_ACTIVE_COLS || state.prevX.length !== n) return null;
  if (state.interior)
    return tryInterior(
      question,
      line,
      about,
      length,
      targetX,
      targetZ,
      system,
      matrix,
      state,
    );
  return tryExterior(
    question,
    line,
    about,
    length,
    targetX,
    targetZ,
    system,
    matrix,
    state,
  );
}

function tryInterior(
  question: IBearingQuestion,
  line: ILevelPoint,
  about: Vector,
  length: number,
  targetX: number,
  targetZ: number,
  system: IBoundedSystem,
  matrix: Quadratic.IMatrix,
  state: IActiveProjectionState,
): {
  readonly result: IBoundedProjection;
  readonly nextState: IActiveProjectionState;
} | null {
  const n: number = matrix.columns;
  const m: number = matrix.rows;
  const nf: number = n - 2;
  const prevX: Float64Array = state.prevX;

  const eqRows: number[] = [];
  for (let r: number = 0; r < m; ++r)
    if (system.lower[r] === system.upper[r]) eqRows.push(r);

  const x: Float64Array = new Float64Array(n);
  x[0] = targetX;
  x[1] = targetZ;

  if (nf > 0) {
    if (eqRows.length === 0) {
      for (let j: number = 2; j < n; ++j) x[j] = prevX[j]!;
    } else {
      const denseEq: Float64Array[] = extractDenseRows(matrix, eqRows);
      const forceRows: Float64Array[] = denseEq.map((row) => row.subarray(2));
      const { kept } = selectIndependentRows(forceRows, nf);
      const k: number = kept.length;
      if (k === 0) {
        for (let j: number = 2; j < n; ++j) x[j] = prevX[j]!;
      } else if (k > MAX_ACTIVE_BASIS) {
        return null;
      } else {
        // Minimum-norm projection onto `E f = r`: solve `(E E^T) lambda = r - E prevForce`.
        const gram: number[][] = Array.from({ length: k }, () =>
          new Array<number>(k).fill(0),
        );
        const rhs: number[] = new Array<number>(k);
        for (let i: number = 0; i < k; ++i) {
          const idx: number = kept[i]!;
          const fullRow: Float64Array = denseEq[idx]!;
          const rowIdx: number = eqRows[idx]!;
          const ei: Float64Array = forceRows[idx]!;
          let dotPrev: number = 0;
          for (let c: number = 0; c < nf; ++c)
            dotPrev += ei[c]! * prevX[2 + c]!;
          rhs[i] =
            system.lower[rowIdx]! -
            fullRow[0]! * targetX -
            fullRow[1]! * targetZ -
            dotPrev;
          for (let j: number = i; j < k; ++j) {
            const ej: Float64Array = forceRows[kept[j]!]!;
            let sum: number = 0;
            for (let c: number = 0; c < nf; ++c) sum += ei[c]! * ej[c]!;
            gram[i]![j] = sum;
            gram[j]![i] = sum;
          }
        }
        const lambda: number[] | null = Dense.solveDenseSystem(gram, rhs);
        if (lambda === null) return null;
        for (let c: number = 0; c < nf; ++c) {
          let delta: number = 0;
          for (let i: number = 0; i < k; ++i)
            delta += forceRows[kept[i]!]![c]! * lambda[i]!;
          x[2 + c] = prevX[2 + c]! + delta;
        }
      }
    }
  }

  const certified: IBoundedProjection | null = verifyFiveChecks(
    question,
    line,
    about,
    length,
    targetX,
    targetZ,
    system,
    matrix,
    x,
    [],
    [],
    [],
    [],
    [],
  );
  if (certified !== null) {
    return {
      result: certified,
      nextState: {
        interior: true,
        prevX: x,
        activeRows: [],
        activeSides: [],
      },
    };
  }

  // If Clarabel left tiny numerical inequality violations (e.g. `1e-11` on unloaded corners)
  // that caused `posErr > near` under the strict 5-check bound, polish once by clamping those
  // slightly violated inequality rows to their exact bounds alongside `eqRows` and re-verifying.
  if (nf > 0) {
    const polishRows: number[] = eqRows.slice();
    const polishBounds: number[] = eqRows.map((r) => system.lower[r]!);
    const { start, index, value } = matrix;
    const ax: Float64Array = new Float64Array(m);
    for (let col: number = 0; col < n; ++col) {
      const xVal: number = x[col]!;
      if (xVal === 0) continue;
      for (let at: number = start[col]!; at < start[col + 1]!; ++at)
        ax[index[at]!] = ax[index[at]!]! + value[at]! * xVal;
    }
    let addedViol: boolean = false;
    for (let r: number = 0; r < m; ++r) {
      const lo: number = system.lower[r]!;
      const hi: number = system.upper[r]!;
      if (lo === hi) continue;
      const v: number = ax[r]!;
      if (lo > -Infinity && v < lo) {
        const scale: number = Math.max(1, Math.abs(lo));
        // Only clamp interior-point rounding noise (`<= 1e-6 * scale`), never genuine large violations.
        if (lo - v <= 1e-6 * scale) {
          polishRows.push(r);
          polishBounds.push(lo);
          addedViol = true;
        }
      } else if (hi < Infinity && v > hi) {
        const scale: number = Math.max(1, Math.abs(hi));
        if (v - hi <= 1e-6 * scale) {
          polishRows.push(r);
          polishBounds.push(hi);
          addedViol = true;
        }
      }
    }
    if (addedViol) {
      const densePol: Float64Array[] = extractDenseRows(matrix, polishRows);
      const forcePol: Float64Array[] = densePol.map((row) => row.subarray(2));
      const { kept } = selectIndependentRows(forcePol, nf);
      const k: number = kept.length;
      if (k > 0 && k <= MAX_ACTIVE_BASIS) {
        const gram: number[][] = Array.from({ length: k }, () =>
          new Array<number>(k).fill(0),
        );
        const rhs: number[] = new Array<number>(k);
        for (let i: number = 0; i < k; ++i) {
          const idx: number = kept[i]!;
          const fullRow: Float64Array = densePol[idx]!;
          const ei: Float64Array = forcePol[idx]!;
          let dotCur: number = 0;
          for (let c: number = 0; c < nf; ++c) dotCur += ei[c]! * x[2 + c]!;
          rhs[i] =
            polishBounds[idx]! -
            fullRow[0]! * targetX -
            fullRow[1]! * targetZ -
            dotCur;
          for (let j: number = i; j < k; ++j) {
            const ej: Float64Array = forcePol[kept[j]!]!;
            let sum: number = 0;
            for (let c: number = 0; c < nf; ++c) sum += ei[c]! * ej[c]!;
            gram[i]![j] = sum;
            gram[j]![i] = sum;
          }
        }
        const lambda: number[] | null = Dense.solveDenseSystem(gram, rhs);
        if (lambda !== null) {
          const polished: Float64Array = x.slice();
          for (let c: number = 0; c < nf; ++c) {
            let delta: number = 0;
            for (let i: number = 0; i < k; ++i)
              delta += forcePol[kept[i]!]![c]! * lambda[i]!;
            polished[2 + c] = polished[2 + c]! + delta;
          }
          const polCertified: IBoundedProjection | null = verifyFiveChecks(
            question,
            line,
            about,
            length,
            targetX,
            targetZ,
            system,
            matrix,
            polished,
            [],
            [],
            [],
            [],
            [],
          );
          if (polCertified !== null) {
            return {
              result: polCertified,
              nextState: {
                interior: true,
                prevX: polished,
                activeRows: [],
                activeSides: [],
              },
            };
          }
        }
      }
    }
  }
  return null;
}

function tryExterior(
  question: IBearingQuestion,
  line: ILevelPoint,
  about: Vector,
  length: number,
  targetX: number,
  targetZ: number,
  system: IBoundedSystem,
  matrix: Quadratic.IMatrix,
  state: IActiveProjectionState,
): {
  readonly result: IBoundedProjection;
  readonly nextState: IActiveProjectionState;
} | null {
  const n: number = matrix.columns;
  const m: number = matrix.rows;
  if (state.activeRows.length === 0) return null;

  // Candidate active set: equalities first, then preceding active inequalities in deterministic order.
  const candRows: number[] = [];
  const candSides: (-1 | 0 | 1)[] = [];
  const candBounds: number[] = [];
  const seen: Uint8Array = new Uint8Array(m);

  for (let r: number = 0; r < m; ++r) {
    const lo: number = system.lower[r]!;
    const hi: number = system.upper[r]!;
    if (lo === hi) {
      seen[r] = 1;
      candRows.push(r);
      candSides.push(0);
      candBounds.push(lo);
    }
  }
  for (let i: number = 0; i < state.activeRows.length; ++i) {
    const r: number = state.activeRows[i]!;
    const side: -1 | 1 = state.activeSides[i]!;
    if (r < 0 || r >= m || seen[r] === 1) continue;
    const bound: number = side === 1 ? system.upper[r]! : system.lower[r]!;
    if (!(Math.abs(bound) < Infinity)) continue;
    seen[r] = 1;
    candRows.push(r);
    candSides.push(side);
    candBounds.push(bound);
  }
  if (candRows.length === 0) return null;

  const denseCand: Float64Array[] = extractDenseRows(matrix, candRows);
  const { kept, ortho } = selectIndependentRows(denseCand, n);
  const k: number = kept.length;
  if (k === 0 || k > MAX_ACTIVE_BASIS) return null;

  const basisRows: number[] = new Array<number>(k);
  const basisSides: (-1 | 0 | 1)[] = new Array<-1 | 0 | 1>(k);
  const basisBounds: number[] = new Array<number>(k);
  const basisDense: Float64Array[] = new Array<Float64Array>(k);
  for (let i: number = 0; i < k; ++i) {
    const idx: number = kept[i]!;
    basisRows[i] = candRows[idx]!;
    basisSides[i] = candSides[idx]!;
    basisBounds[i] = candBounds[idx]!;
    basisDense[i] = denseCand[idx]!;
  }

  // Factor SPD Gram matrix `G = A_B A_B^T` once to compute both:
  // (1) nullspace-centered particular point `x_p = prevX + A_B^T G^-1 (b_B - A_B prevX)`,
  // (2) exact unique dual multipliers `y_B = -G^-1 A_B (H x + c)`.
  const gram: number[][] = Array.from({ length: k }, () =>
    new Array<number>(k).fill(0),
  );
  for (let i: number = 0; i < k; ++i) {
    const ai: Float64Array = basisDense[i]!;
    for (let j: number = i; j < k; ++j) {
      const aj: Float64Array = basisDense[j]!;
      let sum: number = 0;
      for (let col: number = 0; col < n; ++col) sum += ai[col]! * aj[col]!;
      gram[i]![j] = sum;
      gram[j]![i] = sum;
    }
  }
  const solveGram = Dense.prepareDenseSolver(gram);
  if (solveGram === null) return null;

  const prevX: Float64Array = state.prevX;
  const residual: number[] = new Array<number>(k);
  for (let i: number = 0; i < k; ++i) {
    const ai: Float64Array = basisDense[i]!;
    let dot: number = 0;
    for (let col: number = 0; col < n; ++col) dot += ai[col]! * prevX[col]!;
    residual[i] = basisBounds[i]! - dot;
  }
  const mu: number[] = solveGram(residual);
  const x: Float64Array = new Float64Array(n);
  for (let col: number = 0; col < n; ++col) {
    let delta: number = 0;
    for (let i: number = 0; i < k; ++i) delta += basisDense[i]![col]! * mu[i]!;
    x[col] = prevX[col]! + delta;
  }

  // Project standard basis vectors `e_0, e_1` into `ker(A_B)` using orthonormal `ortho`:
  //   u_0 = e_0 - Q^T (Q e_0),  u_1 = e_1 - Q^T (Q e_1).
  // Minimizing 0.5 * ((x_0 - targetX)^2 + (x_1 - targetZ)^2) over `x + span(u_0, u_1)`
  // is a rank-0, rank-1, or rank-2 exact quadratic solve independent of any force nullspace.
  const u0: Float64Array = new Float64Array(n);
  const u1: Float64Array = new Float64Array(n);
  u0[0] = 1;
  u1[1] = 1;
  for (let pass: number = 0; pass < 2; ++pass) {
    for (let b: number = 0; b < ortho.length; ++b) {
      const q: Float64Array = ortho[b]!;
      let dot0: number = 0;
      let dot1: number = 0;
      for (let col: number = 0; col < n; ++col) {
        dot0 += u0[col]! * q[col]!;
        dot1 += u1[col]! * q[col]!;
      }
      for (let col: number = 0; col < n; ++col) {
        const qv: number = q[col]!;
        u0[col] = u0[col]! - dot0 * qv;
        u1[col] = u1[col]! - dot1 * qv;
      }
    }
  }
  const u00: number = u0[0]!;
  const u01: number = u0[1]!;
  const u11: number = u1[1]!;
  const det: number = u00 * u11 - u01 * u01;
  const rx: number = targetX - x[0]!;
  const rz: number = targetZ - x[1]!;
  // Dimensionless Gram determinant floor (1e-12 on unit-norm projected basis `u0, u1`) separating rank-2 faces from rank-1/0 edges/vertices.
  if (det > 1e-12) {
    const a0: number = (u11 * rx - u01 * rz) / det;
    const a1: number = (-u01 * rx + u00 * rz) / det;
    for (let col: number = 0; col < n; ++col)
      x[col] = x[col]! + a0 * u0[col]! + a1 * u1[col]!;
  } else {
    // Rank 1 (support edge) or rank 0 (support vertex); dimensionless 1e-12 squared-norm floor guards division.
    const w: Float64Array = u00 >= u11 ? u0 : u1;
    const denom: number = w[0]! * w[0]! + w[1]! * w[1]!;
    if (denom > 1e-12) {
      const gamma: number = (w[0]! * rx + w[1]! * rz) / denom;
      for (let col: number = 0; col < n; ++col) x[col] = x[col]! + gamma * w[col]!;
    }
  }

  // Exact unique dual multipliers: `A_B A_B^T y_B = -A_B (H x + c)`.
  const gx: number = x[0]! - targetX;
  const gz: number = x[1]! - targetZ;
  const dualRhs: number[] = new Array<number>(k);
  for (let i: number = 0; i < k; ++i) {
    const ai: Float64Array = basisDense[i]!;
    dualRhs[i] = -(ai[0]! * gx + ai[1]! * gz);
  }
  const yRaw: number[] = solveGram(dualRhs);

  const certified: IBoundedProjection | null = verifyFiveChecks(
    question,
    line,
    about,
    length,
    targetX,
    targetZ,
    system,
    matrix,
    x,
    basisRows,
    basisSides,
    basisBounds,
    basisDense,
    yRaw,
  );
  if (certified === null) return null;
  return {
    result: certified,
    nextState: {
      interior: false,
      prevX: x,
      activeRows: state.activeRows,
      activeSides: state.activeSides,
    },
  };
}

/**
 * Certify candidate `(x, yRaw)` with all 5 KKT optimality checks:
 * 1. Full primal feasibility across all original rows + original unscaled 6D wrench equilibrium.
 * 2. Strict dual sign validity (clamping numerical noise within `1e-9 * dualScale` to exact 0).
 * 3. KKT stationarity (`H x + c + A_B^T yDual = 0`) using the strictly sign-valid `yDual`.
 * 4. Complementarity on every active inequality row.
 * 5. Primal/dual objective & distance enclosure strictly inside or strictly outside decision bands.
 */
function verifyFiveChecks(
  question: IBearingQuestion,
  line: ILevelPoint,
  about: Vector,
  length: number,
  targetX: number,
  targetZ: number,
  system: IBoundedSystem,
  matrix: Quadratic.IMatrix,
  x: Float64Array,
  basisRows: readonly number[],
  basisSides: readonly (-1 | 0 | 1)[],
  basisBounds: readonly number[],
  basisDense: readonly Float64Array[],
  yRaw: readonly number[],
): IBoundedProjection | null {
  const n: number = matrix.columns;
  const m: number = matrix.rows;
  const k: number = basisRows.length;

  // Check 1a: Full row-normalized primal feasibility across all `m` original rows
  // (including every equality row omitted by row-rank filtering — catches augmented RHS
  // inconsistencies and near-singular rows without masking residual behind a `1` floor).
  const ax: Float64Array = new Float64Array(m);
  const rowMax: Float64Array = new Float64Array(m);
  const { start, index, value } = matrix;
  for (let col: number = 0; col < n; ++col) {
    const xVal: number = x[col]!;
    if (!(Math.abs(xVal) < Infinity)) return null;
    for (let at: number = start[col]!; at < start[col + 1]!; ++at) {
      const r: number = index[at]!;
      const a: number = value[at]!;
      const absA: number = Math.abs(a);
      if (absA > rowMax[r]!) rowMax[r] = absA;
      if (xVal !== 0) ax[r] = ax[r]! + a * xVal;
    }
  }
  const rowNormSq: Float64Array = new Float64Array(m);
  for (let col: number = 0; col < n; ++col) {
    for (let at: number = start[col]!; at < start[col + 1]!; ++at) {
      const r: number = index[at]!;
      const mVal: number = rowMax[r]!;
      if (mVal > 0) {
        const s: number = value[at]! / mVal;
        rowNormSq[r] = rowNormSq[r]! + s * s;
      }
    }
  }
  let rowViolSum: number = 0;
  for (let r: number = 0; r < m; ++r) {
    const v: number = ax[r]!;
    const lo: number = system.lower[r]!;
    const hi: number = system.upper[r]!;
    const mVal: number = rowMax[r]!;
    const boundScale: number = Math.max(
      lo > -Infinity ? Math.abs(lo) : 0,
      hi < Infinity ? Math.abs(hi) : 0,
    );
    if (mVal === 0) {
      // Dimensionless binary64 zero-row feasibility floor (~50 * EPSILON) on scaled bounds.
      if (!(0 >= lo - 1e-14 && 0 <= hi + 1e-14)) return null;
      continue;
    }
    // IEEE 754 binary64 subnormal safety floor (`1e-290`) preventing underflow in `rowNorm`.
    if (mVal < 1e-290) return null;
    const rowNorm: number = mVal * Math.sqrt(rowNormSq[r]!);
    const geomScale: number = Math.max(rowNorm, boundScale);
    // Dimensionless binary64 active-set primal feasibility ceiling (1e-9 of scaled row/bound norm).
    const tol: number = 1e-9 * geomScale;
    if (!(v >= lo - tol && v <= hi + tol)) return null;
    const viol: number = v < lo ? lo - v : v > hi ? v - hi : 0;
    if (viol > 0) rowViolSum += viol / rowNorm;
  }

  // Check 1b: Exact original unscaled 6D wrench equilibrium and induced positional error in metres.
  const px: number = x[0]! * length;
  const pz: number = x[1]! * length;
  if (!(Math.abs(px) < Infinity) || !(Math.abs(pz) < Infinity)) return null;
  const wrench = measureOriginalWrench(
    question,
    about,
    length,
    system,
    x,
    px,
    pz,
    rowViolSum,
  );
  if (wrench === null) return null;

  // Check 2: Dual sign feasibility (strictly sign-valid `yDual`).
  let maxAbsY: number = 0;
  for (let i: number = 0; i < k; ++i) {
    const ay: number = Math.abs(yRaw[i]!);
    if (!(ay < Infinity)) return null;
    if (ay > maxAbsY) maxAbsY = ay;
  }
  const dualScale: number = Math.max(
    1,
    Math.abs(targetX),
    Math.abs(targetZ),
    maxAbsY,
  );
  // Dimensionless binary64 dual sign feasibility tolerance (1e-9 of scaled dual norm).
  const dualSignTol: number = 1e-9 * dualScale;
  const yDual: Float64Array = new Float64Array(k);
  for (let i: number = 0; i < k; ++i) {
    const side: -1 | 0 | 1 = basisSides[i]!;
    const yi: number = yRaw[i]!;
    if (side === 1) {
      if (yi < -dualSignTol) return null;
      yDual[i] = yi > 0 ? yi : 0;
    } else if (side === -1) {
      if (yi > dualSignTol) return null;
      yDual[i] = yi < 0 ? yi : 0;
    } else {
      yDual[i] = yi;
    }
  }

  // Check 3: KKT stationarity (`H x + c + A_B^T yDual = 0`) using strictly sign-valid `yDual`.
  const statScale: number = Math.max(
    1,
    Math.abs(targetX),
    Math.abs(targetZ),
    Math.abs(x[0]!),
    Math.abs(x[1]!),
    dualScale,
  );
  let w0: number = -targetX;
  let w1: number = -targetZ;
  for (let j: number = 0; j < n; ++j) {
    let aty: number = 0;
    for (let i: number = 0; i < k; ++i) aty += basisDense[i]![j]! * yDual[i]!;
    const cj: number = j === 0 ? -targetX : j === 1 ? -targetZ : 0;
    const hjx: number = j < 2 ? x[j]! : 0;
    if (j === 0) w0 = cj + aty;
    else if (j === 1) w1 = cj + aty;
    const resid: number = Math.abs(hjx + cj + aty);
    // Dimensionless binary64 KKT stationarity tolerance (1e-8 on position cols, 1e-9 on force cols).
    const colTol: number = (j < 2 ? 1e-8 : 1e-9) * statScale;
    if (!(resid <= colTol)) return null;
  }

  // Check 4: Complementarity on all active inequality rows.
  const t2: number = targetX * targetX + targetZ * targetZ;
  const objScale: number = Math.max(
    1,
    t2,
    x[0]! * x[0]! + x[1]! * x[1]!,
  );
  for (let i: number = 0; i < k; ++i) {
    if (basisSides[i] === 0) continue;
    const r: number = basisRows[i]!;
    const bound: number = basisBounds[i]!;
    const gap: number = ax[r]! - bound;
    const rowScale: number = Math.max(1, Math.abs(bound));
    // Dimensionless active-row gap (1e-7) and complementarity product (1e-8) ceilings relative to row/objective scale.
    if (!(Math.abs(gap) <= 1e-7 * rowScale)) return null;
    if (!(Math.abs(yDual[i]! * gap) <= 1e-8 * objScale)) return null;
  }

  // Check 5: Primal/dual objective & distance enclosure strictly within tolerance.
  const primalObj: number =
    0.5 * (x[0]! * x[0]! + x[1]! * x[1]!) -
    targetX * x[0]! -
    targetZ * x[1]!;
  let linearDual: number = 0;
  for (let i: number = 0; i < k; ++i) linearDual += yDual[i]! * basisBounds[i]!;
  const dualObj: number = -0.5 * (w0 * w0 + w1 * w1) - linearDual;
  // Dimensionless 1e-7 relative primal-dual objective gap ceiling certifying strong duality.
  if (
    !(Math.abs(primalObj) < Infinity) ||
    !(Math.abs(dualObj) < Infinity) ||
    !(Math.abs(primalObj - dualObj) <= 1e-7 * objScale)
  )
    return null;

  const dx: number = px - (line.x - about.x);
  const dz: number = pz - (line.z - about.z);
  const dHigh: number = AutoMovieGeometryMath.hypot(dx, dz);
  const dLowSq: number = Math.max(0, 2 * dualObj + t2);
  const dLow: number = Math.sqrt(dLowSq) * length;
  if (!(dHigh < Infinity) || !(dLow < Infinity)) return null;

  const scale: number = Math.max(
    length,
    AutoMovieGeometryMath.hypot(line.x - about.x, line.z - about.z),
  );
  // Strictly preserve `question.near` AND bound induced positional error `wrench.posErr`
  // in metres so large-coordinate moment residuals (e.g. `x = ±65536`, `target = 2^-15`,
  // `near = 1e-6`) never falsely certify `0` or an inaccurate distance.
  const distTol: number = Math.max(question.near, 1e-6 * dHigh);
  if (!(Math.abs(dHigh - dLow) <= distTol)) return null;

  if (dHigh <= question.near) {
    if (!(dHigh + wrench.posErr <= question.near)) return null;
    return { type: "certified", reserve: 0 };
  }
  // Certify negative reserve only when outside max(near, 1e-5 * scale) (dimensionless separation
  // margin) and induced positional error is <= 1e-4 of `dHigh` (0.01% relative).
  const clearOutside: number = Math.max(question.near, 1e-5 * scale);
  if (
    dLow > clearOutside &&
    dHigh > clearOutside &&
    wrench.posErr <= 1e-4 * dHigh &&
    dHigh - wrench.posErr > question.near
  )
    return { type: "certified", reserve: -dHigh };
  return null;
}

/**
 * Measure unscaled 6D force and moment equilibrium residuals and induced horizontal
 * line-of-action displacement error in metres using the exact minimum singular value
 * `|force.y|` of the horizontal-plane moment operator, combining wrench residuals with
 * lever-amplified constraint violations.
 */
function measureOriginalWrench(
  question: IBearingQuestion,
  about: Vector,
  length: number,
  system: IBoundedSystem,
  x: Float64Array,
  px: number,
  pz: number,
  rowViolSum: number,
): { readonly posErr: number } | null {
  const { contacts, force, twist } = question;
  const size: number = system.size;
  const fyAbs: number = Math.abs(force.y);
  if (!(size > 0) || !(fyAbs > 0)) return null;
  const along: Vector = V.scale(force, 1 / size);
  let fx: number = 0;
  let fy: number = 0;
  let fz: number = 0;
  let mx: number = pz * force.y;
  let my: number = px * force.z - pz * force.x;
  let mz: number = -px * force.y;

  let cornerIdx: number = 0;
  for (let cIdx: number = 0; cIdx < contacts.length; ++cIdx) {
    const contact = contacts[cIdx]!;
    for (let k: number = 0; k < contact.corners.length; ++k) {
      const meta = system.corners[cornerIdx]!;
      const corner: Vector = contact.corners[k]!;
      const ax: number = corner.x - about.x;
      const ay: number = corner.y - about.y;
      const az: number = corner.z - about.z;
      let cx: number;
      let cy: number;
      let cz: number;
      if (meta.normal !== null) {
        const fn: number = x[meta.first]! * system.units[meta.first]!;
        cx = fn * meta.normal.x;
        cy = fn * meta.normal.y;
        cz = fn * meta.normal.z;
      } else {
        cx = x[meta.first]! * system.units[meta.first]!;
        cy = x[meta.first + 1]! * system.units[meta.first + 1]!;
        cz = x[meta.first + 2]! * system.units[meta.first + 2]!;
      }
      fx += cx;
      fy += cy;
      fz += cz;
      mx += ay * cz - az * cy;
      my += az * cx - ax * cz;
      mz += ax * cy - ay * cx;
      ++cornerIdx;
    }
  }
  const forceErr: number = V.distance({ x: fx, y: fy, z: fz }, force);
  const momentErr: number = V.distance(
    { x: mx, y: my, z: mz },
    V.scale(along, twist),
  );
  const lever: number = Math.max(length, AutoMovieGeometryMath.hypot(px, pz));
  // Dimensionless 1e-6 relative 6D force and moment equilibrium ceiling against `size` and `lever`.
  if (!(forceErr <= 1e-6 * size && momentErr <= 1e-6 * size * Math.max(1, lever)))
    return null;
  const posErr: number =
    (momentErr + forceErr * lever + rowViolSum * size * length) / fyAbs;
  return posErr >= 0 && posErr < Infinity ? { posErr } : null;
}

/** Extract dense row vectors for a selected subset of CSC row indices in one O(nnz) pass. */
function extractDenseRows(
  matrix: Quadratic.IMatrix,
  rows: readonly number[],
): Float64Array[] {
  const n: number = matrix.columns;
  const rowMap: Int32Array = new Int32Array(matrix.rows).fill(-1);
  const out: Float64Array[] = new Array<Float64Array>(rows.length);
  for (let i: number = 0; i < rows.length; ++i) {
    rowMap[rows[i]!] = i;
    out[i] = new Float64Array(n);
  }
  const { start, index, value } = matrix;
  for (let col: number = 0; col < n; ++col) {
    for (let at: number = start[col]!; at < start[col + 1]!; ++at) {
      const slot: number = rowMap[index[at]!]!;
      if (slot >= 0) out[slot]![col] = out[slot]![col]! + value[at]!;
    }
  }
  return out;
}

/**
 * Deterministic 2-pass Modified Gram-Schmidt row-rank filter selecting linearly
 * independent rows in declared order and returning their orthonormal basis.
 */
function selectIndependentRows(
  rows: readonly Float64Array[],
  width: number,
): {
  readonly kept: number[];
  readonly ortho: Float64Array[];
} {
  const kept: number[] = [];
  const ortho: Float64Array[] = [];
  const work: Float64Array = new Float64Array(width);
  for (let r: number = 0; r < rows.length; ++r) {
    const src: Float64Array = rows[r]!;
    let maxAbs: number = 0;
    for (let j: number = 0; j < width; ++j) {
      const a: number = Math.abs(src[j]!);
      if (a > maxAbs) maxAbs = a;
    }
    if (!(maxAbs > 0)) continue;
    let origSq: number = 0;
    for (let j: number = 0; j < width; ++j) {
      const scaled: number = src[j]! / maxAbs;
      work[j] = scaled;
      origSq += scaled * scaled;
    }
    const origNorm: number = Math.sqrt(origSq);
    if (!(origNorm > 0)) continue;
    const invOrig: number = 1 / origNorm;
    if (!(invOrig < Infinity)) continue;
    for (let j: number = 0; j < width; ++j) work[j] = work[j]! * invOrig;
    for (let pass: number = 0; pass < 2; ++pass) {
      for (let b: number = 0; b < ortho.length; ++b) {
        const q: Float64Array = ortho[b]!;
        let dot: number = 0;
        for (let j: number = 0; j < width; ++j) dot += work[j]! * q[j]!;
        if (dot === 0) continue;
        for (let j: number = 0; j < width; ++j) work[j] = work[j]! - dot * q[j]!;
      }
    }
    let remSq: number = 0;
    for (let j: number = 0; j < width; ++j) remSq += work[j]! * work[j]!;
    const remNorm: number = Math.sqrt(remSq);
    // Dimensionless Modified Gram-Schmidt unit-row independence floor (1e-9 on unit-normalized rows).
    if (remNorm > 1e-9) {
      const unit: Float64Array = new Float64Array(width);
      const inv: number = 1 / remNorm;
      for (let j: number = 0; j < width; ++j) unit[j] = work[j]! * inv;
      ortho.push(unit);
      kept.push(r);
      if (kept.length === width) break;
    }
  }
  return { kept, ortho };
}

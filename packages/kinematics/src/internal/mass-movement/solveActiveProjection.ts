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

  if (nf <= 0 || eqRows.length === 0) {
    const x: Float64Array = new Float64Array(n);
    x[0] = targetX;
    x[1] = targetZ;
    for (let j: number = 2; j < n; ++j) x[j] = prevX[j]!;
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
    if (certified === null) return null;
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

  const denseEq: Float64Array[] = extractDenseRows(matrix, eqRows);
  const forceRows: Float64Array[] = new Array<Float64Array>(denseEq.length);
  for (let i: number = 0; i < denseEq.length; ++i)
    forceRows[i] = denseEq[i]!.subarray(2);

  // Stage 1: Project only strictly-loaded corners while freezing unloaded zero-eligible corners
  // at exact 0. If a projection step pushes a lightly-loaded zero-eligible corner below its
  // cone/normal bound, drop those violated zero-eligible corners to exact 0 and re-project
  // (up to 3 active-corner drop passes) before falling through to Clarabel.
  const { contacts } = question;
  const cornerCount: number = system.corners.length;
  const cornerAllowsZero: Uint8Array = new Uint8Array(cornerCount);
  const cornerActive: Uint8Array = new Uint8Array(cornerCount);
  const colCovered: Uint8Array = new Uint8Array(nf);
  const colToCorner: Int32Array = new Int32Array(nf).fill(-1);
  let activeCorners: number = 0;

  for (let ci: number = 0; ci < cornerCount; ++ci) {
    const meta = system.corners[ci]!;
    const contact = contacts[meta.contact]!;
    const startCol: number = meta.first - 2;
    const dim: number = meta.normal !== null ? 1 : 3;
    const allowsZero: boolean =
      contact.force === null &&
      contact.share === null &&
      (contact.pull ?? 0) === 0 &&
      (!contact.passes || (contact.passes.least <= 0 && contact.passes.most >= 0));
    if (allowsZero) cornerAllowsZero[ci] = 1;
    let magSq: number = 0;
    for (let d: number = 0; d < dim; ++d) {
      colCovered[startCol + d] = 1;
      colToCorner[startCol + d] = ci;
      const v: number = prevX[meta.first + d]!;
      magSq += v * v;
    }
    // Dimensionless unloaded-corner noise threshold (1e-6 in unit-scaled force variables) separates
    // strictly loaded interior corners from unloaded corners carrying interior-point rounding noise.
    if (!allowsZero || magSq > 1e-12) {
      cornerActive[ci] = 1;
      ++activeCorners;
    }
  }

  let curForce: Float64Array = prevX.subarray(2);
  for (let dropPass: number = 0; dropPass < 6 && activeCorners > 0; ++dropPass) {
    const loadedBase: Float64Array = new Float64Array(nf);
    const loadedCols: number[] = [];
    for (let ci: number = 0; ci < cornerCount; ++ci) {
      if (cornerActive[ci] === 0) continue;
      const meta = system.corners[ci]!;
      const startCol: number = meta.first - 2;
      const dim: number = meta.normal !== null ? 1 : 3;
      for (let d: number = 0; d < dim; ++d) {
        const col: number = startCol + d;
        loadedBase[col] = curForce[col]!;
        loadedCols.push(col);
      }
    }
    for (let c: number = 0; c < nf; ++c) {
      if (colCovered[c] === 0) {
        loadedBase[c] = curForce[c]!;
        loadedCols.push(c);
      }
    }
    if (loadedCols.length === 0) break;
    const attempt = projectInteriorColumns(
      question,
      line,
      about,
      length,
      targetX,
      targetZ,
      system,
      matrix,
      eqRows,
      denseEq,
      forceRows,
      loadedBase,
      loadedCols,
    );
    if (attempt === null) break;
    if (attempt.certified !== null) {
      return {
        result: attempt.certified,
        nextState: {
          interior: true,
          prevX: attempt.x,
          activeRows: [],
          activeSides: [],
        },
      };
    }
    // Identify zero-eligible active corners that genuinely violated an inequality row on
    // `attempt.x` (ignoring sub-1e-12 binary64 rounding) and drop them to exact 0.
    const candX: Float64Array = attempt.x;
    const { start, index, value } = matrix;
    const axCand: Float64Array = new Float64Array(m);
    for (let col: number = 0; col < n; ++col) {
      const xVal: number = candX[col]!;
      if (xVal === 0) continue;
      for (let at: number = start[col]!; at < start[col + 1]!; ++at)
        axCand[index[at]!] = axCand[index[at]!]! + value[at]! * xVal;
    }
    const rowViol: Uint8Array = new Uint8Array(m);
    let anyRowViol: boolean = false;
    for (let r: number = 0; r < m; ++r) {
      const lo: number = system.lower[r]!;
      const hi: number = system.upper[r]!;
      if (lo === hi) continue;
      const v: number = axCand[r]!;
      // Dimensionless binary64 noise floor (1e-12) so 1-ULP rounding never drops a loaded corner.
      if (lo > -Infinity && v < lo - 1e-12 * Math.max(1, Math.abs(lo))) {
        rowViol[r] = 1;
        anyRowViol = true;
      } else if (hi < Infinity && v > hi + 1e-12 * Math.max(1, Math.abs(hi))) {
        rowViol[r] = 1;
        anyRowViol = true;
      }
    }
    if (!anyRowViol) break;
    let dropped: number = 0;
    for (let col: number = 2; col < n; ++col) {
      const ci: number = colToCorner[col - 2]!;
      if (ci < 0 || cornerActive[ci] === 0 || cornerAllowsZero[ci] === 0) continue;
      for (let at: number = start[col]!; at < start[col + 1]!; ++at) {
        if (rowViol[index[at]!] === 1) {
          cornerActive[ci] = 0;
          --activeCorners;
          ++dropped;
          break;
        }
      }
    }
    if (dropped === 0) break;
    curForce = candX.subarray(2);
  }

  // Stage 2: Full-column equality projection onto `E f = r` across all `nf` force columns.
  const fullBase: Float64Array = prevX.subarray(2);
  const fullRes = selectIndependentRows(forceRows, nf, MAX_ACTIVE_BASIS);
  if (fullRes === null) return null;
  const { kept } = fullRes;
  const k: number = kept.length;
  const x: Float64Array = new Float64Array(n);
  x[0] = targetX;
  x[1] = targetZ;
  if (k === 0) {
    for (let j: number = 2; j < n; ++j) x[j] = prevX[j]!;
  } else {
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
      for (let c: number = 0; c < nf; ++c) dotPrev += ei[c]! * fullBase[c]!;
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
    const solveGram = Dense.prepareDenseSolver(gram);
    if (solveGram === null) return null;
    const lambda: number[] = solveGram(rhs);
    for (let c: number = 0; c < nf; ++c) {
      let delta: number = 0;
      for (let i: number = 0; i < k; ++i)
        delta += forceRows[kept[i]!]![c]! * lambda[i]!;
      x[2 + c] = fullBase[c]! + delta;
    }
    // One iterative refinement pass reusing the factored Gram solver drops normal-equations
    // residual from ~1e-13 to machine precision (~1e-16 << near) on large sliding bases.
    const rhs2: number[] = new Array<number>(k);
    for (let i: number = 0; i < k; ++i) {
      const idx: number = kept[i]!;
      const fullRow: Float64Array = denseEq[idx]!;
      const rowIdx: number = eqRows[idx]!;
      const ei: Float64Array = forceRows[idx]!;
      let dotCur: number = 0;
      for (let c: number = 0; c < nf; ++c) dotCur += ei[c]! * x[2 + c]!;
      rhs2[i] =
        system.lower[rowIdx]! -
        fullRow[0]! * targetX -
        fullRow[1]! * targetZ -
        dotCur;
    }
    const lambda2: number[] = solveGram(rhs2);
    for (let c: number = 0; c < nf; ++c) {
      let delta: number = 0;
      for (let i: number = 0; i < k; ++i)
        delta += forceRows[kept[i]!]![c]! * lambda2[i]!;
      x[2 + c] = x[2 + c]! + delta;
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

  // Stage 3: Bounded single-step polish for small inequality rounding noise (e.g. `1e-11` on
  // constrained/shared-pull rows that Stage 1 did not zero). Cap candidate rows so dense MGS
  // never runs on hundreds of redundant unloaded-corner pyramid edges.
  const maxPolishCand: number = 2 * MAX_ACTIVE_BASIS;
  const polishRows: number[] = eqRows.slice();
  const polishBounds: number[] = new Array<number>(eqRows.length);
  for (let i: number = 0; i < eqRows.length; ++i)
    polishBounds[i] = system.lower[eqRows[i]!]!;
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
        if (polishRows.length >= maxPolishCand) return null;
        polishRows.push(r);
        polishBounds.push(lo);
        addedViol = true;
      }
    } else if (hi < Infinity && v > hi) {
      const scale: number = Math.max(1, Math.abs(hi));
      if (v - hi <= 1e-6 * scale) {
        if (polishRows.length >= maxPolishCand) return null;
        polishRows.push(r);
        polishBounds.push(hi);
        addedViol = true;
      }
    }
  }
  if (addedViol) {
    const densePol: Float64Array[] = extractDenseRows(matrix, polishRows);
    const forcePol: Float64Array[] = new Array<Float64Array>(densePol.length);
    for (let i: number = 0; i < densePol.length; ++i)
      forcePol[i] = densePol[i]!.subarray(2);
    const polRes = selectIndependentRows(forcePol, nf, MAX_ACTIVE_BASIS);
    if (polRes !== null && polRes.kept.length > 0) {
      const pKept: number[] = polRes.kept;
      const pk: number = pKept.length;
      const gram: number[][] = Array.from({ length: pk }, () =>
        new Array<number>(pk).fill(0),
      );
      const rhs: number[] = new Array<number>(pk);
      for (let i: number = 0; i < pk; ++i) {
        const idx: number = pKept[i]!;
        const fullRow: Float64Array = densePol[idx]!;
        const ei: Float64Array = forcePol[idx]!;
        let dotCur: number = 0;
        for (let c: number = 0; c < nf; ++c) dotCur += ei[c]! * x[2 + c]!;
        rhs[i] =
          polishBounds[idx]! -
          fullRow[0]! * targetX -
          fullRow[1]! * targetZ -
          dotCur;
        for (let j: number = i; j < pk; ++j) {
          const ej: Float64Array = forcePol[pKept[j]!]!;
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
          for (let i: number = 0; i < pk; ++i)
            delta += forcePol[pKept[i]!]![c]! * lambda[i]!;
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
  return null;
}

/**
 * Project `baseForce` onto `eqRows` varying only the selected `freeCols` subset (leaving all
 * excluded columns fixed at `baseForce`, e.g. exact 0 for unloaded corners) and certify with
 * all five KKT checks.
 */
function projectInteriorColumns(
  question: IBearingQuestion,
  line: ILevelPoint,
  about: Vector,
  length: number,
  targetX: number,
  targetZ: number,
  system: IBoundedSystem,
  matrix: Quadratic.IMatrix,
  eqRows: readonly number[],
  denseEq: readonly Float64Array[],
  forceRows: readonly Float64Array[],
  baseForce: Float64Array,
  freeCols: readonly number[],
): {
  readonly certified: IBoundedProjection | null;
  readonly x: Float64Array;
} | null {
  const n: number = matrix.columns;
  const nf: number = n - 2;
  const subW: number = freeCols.length;
  const rowCount: number = eqRows.length;
  const subRows: Float64Array[] = new Array<Float64Array>(rowCount);
  for (let i: number = 0; i < rowCount; ++i) {
    const src: Float64Array = forceRows[i]!;
    const sub: Float64Array = new Float64Array(subW);
    for (let u: number = 0; u < subW; ++u) sub[u] = src[freeCols[u]!]!;
    subRows[i] = sub;
  }
  const indep = selectIndependentRows(subRows, subW, MAX_ACTIVE_BASIS);
  if (indep === null) return null;
  const { kept } = indep;
  const k: number = kept.length;
  const x: Float64Array = new Float64Array(n);
  x[0] = targetX;
  x[1] = targetZ;
  for (let c: number = 0; c < nf; ++c) x[2 + c] = baseForce[c]!;
  if (k > 0) {
    const gram: number[][] = Array.from({ length: k }, () =>
      new Array<number>(k).fill(0),
    );
    const rhs: number[] = new Array<number>(k);
    for (let i: number = 0; i < k; ++i) {
      const idx: number = kept[i]!;
      const fullRow: Float64Array = denseEq[idx]!;
      const rowIdx: number = eqRows[idx]!;
      const ei: Float64Array = subRows[idx]!;
      const fFull: Float64Array = forceRows[idx]!;
      let dotPrev: number = 0;
      for (let u: number = 0; u < subW; ++u) {
        const col: number = freeCols[u]!;
        dotPrev += fFull[col]! * baseForce[col]!;
      }
      rhs[i] =
        system.lower[rowIdx]! -
        fullRow[0]! * targetX -
        fullRow[1]! * targetZ -
        dotPrev;
      for (let j: number = i; j < k; ++j) {
        const ej: Float64Array = subRows[kept[j]!]!;
        let sum: number = 0;
        for (let u: number = 0; u < subW; ++u) sum += ei[u]! * ej[u]!;
        gram[i]![j] = sum;
        gram[j]![i] = sum;
      }
    }
    const solveGram = Dense.prepareDenseSolver(gram);
    if (solveGram === null) return null;
    const lambda: number[] = solveGram(rhs);
    for (let u: number = 0; u < subW; ++u) {
      let delta: number = 0;
      for (let i: number = 0; i < k; ++i)
        delta += subRows[kept[i]!]![u]! * lambda[i]!;
      const col: number = freeCols[u]!;
      x[2 + col] = baseForce[col]! + delta;
    }
    // One iterative refinement pass reusing the factored Gram solver.
    const rhs2: number[] = new Array<number>(k);
    for (let i: number = 0; i < k; ++i) {
      const idx: number = kept[i]!;
      const fullRow: Float64Array = denseEq[idx]!;
      const rowIdx: number = eqRows[idx]!;
      const fFull: Float64Array = forceRows[idx]!;
      let dotCur: number = 0;
      for (let u: number = 0; u < subW; ++u) {
        const col: number = freeCols[u]!;
        dotCur += fFull[col]! * x[2 + col]!;
      }
      rhs2[i] =
        system.lower[rowIdx]! -
        fullRow[0]! * targetX -
        fullRow[1]! * targetZ -
        dotCur;
    }
    const lambda2: number[] = solveGram(rhs2);
    for (let u: number = 0; u < subW; ++u) {
      let delta: number = 0;
      for (let i: number = 0; i < k; ++i)
        delta += subRows[kept[i]!]![u]! * lambda2[i]!;
      const col: number = freeCols[u]!;
      x[2 + col] = x[2 + col]! + delta;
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
  return { certified, x };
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
  // Contact-local block deduplication (Astra A1): an unloaded frictional corner has up to 17
  // tight pyramid rows touching only its 3 local Cartesian columns. Filtering single-corner
  // inequality rows via tiny local <=3x3 MGS before global MGS removes redundant facets in
  // O(corners) flops while preserving the exact row span in declared order.
  const cornerCount: number = system.corners.length;
  const colCorner: Int32Array = new Int32Array(n).fill(-1);
  for (let ci: number = 0; ci < cornerCount; ++ci) {
    const meta = system.corners[ci]!;
    const dim: number = meta.normal !== null ? 1 : 3;
    for (let d: number = 0; d < dim; ++d) colCorner[meta.first + d] = ci;
  }
  const localOrtho: (Float64Array[] | undefined)[] = new Array(cornerCount);
  const filteredIdx: number[] = [];
  for (let i: number = 0; i < denseCand.length; ++i) {
    if (candSides[i] === 0) {
      filteredIdx.push(i);
      continue;
    }
    const row: Float64Array = denseCand[i]!;
    let owner: number = -2;
    for (let col: number = 0; col < n; ++col) {
      if (row[col] === 0) continue;
      const ci: number = colCorner[col]!;
      if (ci < 0 || (owner !== -2 && owner !== ci)) {
        owner = -1;
        break;
      }
      owner = ci;
    }
    if (owner < 0) {
      filteredIdx.push(i);
      continue;
    }
    const meta = system.corners[owner]!;
    const dim: number = meta.normal !== null ? 1 : 3;
    let basis: Float64Array[] | undefined = localOrtho[owner];
    if (basis === undefined) {
      basis = [];
      localOrtho[owner] = basis;
    }
    if (basis.length >= dim) continue;
    const loc: Float64Array = new Float64Array(dim);
    let maxA: number = 0;
    for (let d: number = 0; d < dim; ++d) {
      const v: number = row[meta.first + d]!;
      loc[d] = v;
      const av: number = Math.abs(v);
      if (av > maxA) maxA = av;
    }
    if (!(maxA > 0)) continue;
    let nSq: number = 0;
    for (let d: number = 0; d < dim; ++d) {
      loc[d] = loc[d]! / maxA;
      nSq += loc[d]! * loc[d]!;
    }
    const invN: number = 1 / Math.sqrt(nSq);
    for (let d: number = 0; d < dim; ++d) loc[d] = loc[d]! * invN;
    for (let pass: number = 0; pass < 2; ++pass) {
      for (let b: number = 0; b < basis.length; ++b) {
        const q: Float64Array = basis[b]!;
        let dot: number = 0;
        for (let d: number = 0; d < dim; ++d) dot += loc[d]! * q[d]!;
        for (let d: number = 0; d < dim; ++d) loc[d] = loc[d]! - dot * q[d]!;
      }
    }
    let rSq: number = 0;
    for (let d: number = 0; d < dim; ++d) rSq += loc[d]! * loc[d]!;
    const rNorm: number = Math.sqrt(rSq);
    if (rNorm > 1e-9) {
      const invR: number = 1 / rNorm;
      for (let d: number = 0; d < dim; ++d) loc[d] = loc[d]! * invR;
      basis.push(loc);
      filteredIdx.push(i);
    }
  }
  const filteredDense: Float64Array[] = new Array<Float64Array>(filteredIdx.length);
  for (let i: number = 0; i < filteredIdx.length; ++i)
    filteredDense[i] = denseCand[filteredIdx[i]!]!;

  const indep = selectIndependentRows(filteredDense, n, MAX_ACTIVE_BASIS);
  if (indep === null) return null;
  const { kept: keptFiltered, ortho } = indep;
  const k: number = keptFiltered.length;
  if (k === 0) return null;

  const basisRows: number[] = new Array<number>(k);
  const basisSides: (-1 | 0 | 1)[] = new Array<-1 | 0 | 1>(k);
  const basisBounds: number[] = new Array<number>(k);
  const basisDense: Float64Array[] = new Array<Float64Array>(k);
  for (let i: number = 0; i < k; ++i) {
    const idx: number = filteredIdx[keptFiltered[i]!]!;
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
  const residual2: number[] = new Array<number>(k);
  for (let i: number = 0; i < k; ++i) {
    const ai: Float64Array = basisDense[i]!;
    let dot: number = 0;
    for (let col: number = 0; col < n; ++col) dot += ai[col]! * x[col]!;
    residual2[i] = basisBounds[i]! - dot;
  }
  const mu2: number[] = solveGram(residual2);
  for (let col: number = 0; col < n; ++col) {
    let delta: number = 0;
    for (let i: number = 0; i < k; ++i) delta += basisDense[i]![col]! * mu2[i]!;
    x[col] = x[col]! + delta;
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
 *
 * Tracks each row's non-zero column span `[first, last]` to skip disjoint support
 * inner products without changing any floating-point sum, and aborts early if the
 * independent rank exceeds `maxKeep`.
 */
function selectIndependentRows(
  rows: readonly Float64Array[],
  width: number,
  maxKeep: number,
): {
  readonly kept: number[];
  readonly ortho: Float64Array[];
} | null {
  const kept: number[] = [];
  const ortho: Float64Array[] = [];
  const orthoFirst: number[] = [];
  const orthoLast: number[] = [];
  const work: Float64Array = new Float64Array(width);
  for (let r: number = 0; r < rows.length; ++r) {
    const src: Float64Array = rows[r]!;
    let maxAbs: number = 0;
    let wFirst: number = width;
    let wLast: number = -1;
    for (let j: number = 0; j < width; ++j) {
      const a: number = Math.abs(src[j]!);
      if (a > 0) {
        if (j < wFirst) wFirst = j;
        wLast = j;
        if (a > maxAbs) maxAbs = a;
      }
    }
    if (!(maxAbs > 0)) continue;
    work.fill(0, 0, wFirst);
    work.fill(0, wLast + 1, width);
    let origSq: number = 0;
    for (let j: number = wFirst; j <= wLast; ++j) {
      const scaled: number = src[j]! / maxAbs;
      work[j] = scaled;
      origSq += scaled * scaled;
    }
    const origNorm: number = Math.sqrt(origSq);
    if (!(origNorm > 0)) continue;
    const invOrig: number = 1 / origNorm;
    if (!(invOrig < Infinity)) continue;
    for (let j: number = wFirst; j <= wLast; ++j) work[j] = work[j]! * invOrig;
    const oLen: number = ortho.length;
    for (let pass: number = 0; pass < 2; ++pass) {
      for (let b: number = 0; b < oLen; ++b) {
        const qFirst: number = orthoFirst[b]!;
        const qLast: number = orthoLast[b]!;
        const ovLo: number = wFirst > qFirst ? wFirst : qFirst;
        const ovHi: number = wLast < qLast ? wLast : qLast;
        if (ovLo > ovHi) continue;
        const q: Float64Array = ortho[b]!;
        let dot: number = 0;
        for (let j: number = ovLo; j <= ovHi; ++j) dot += work[j]! * q[j]!;
        if (dot === 0) continue;
        for (let j: number = qFirst; j <= qLast; ++j)
          work[j] = work[j]! - dot * q[j]!;
        if (qFirst < wFirst) wFirst = qFirst;
        if (qLast > wLast) wLast = qLast;
      }
    }
    let remSq: number = 0;
    let uFirst: number = width;
    let uLast: number = -1;
    for (let j: number = wFirst; j <= wLast; ++j) {
      const v: number = work[j]!;
      if (v !== 0) {
        remSq += v * v;
        if (j < uFirst) uFirst = j;
        uLast = j;
      }
    }
    const remNorm: number = Math.sqrt(remSq);
    // Dimensionless Modified Gram-Schmidt unit-row independence floor (1e-9 on unit-normalized rows).
    if (remNorm > 1e-9) {
      if (kept.length >= maxKeep) return null;
      const unit: Float64Array = new Float64Array(width);
      const inv: number = 1 / remNorm;
      for (let j: number = uFirst; j <= uLast; ++j) unit[j] = work[j]! * inv;
      ortho.push(unit);
      orthoFirst.push(uFirst);
      orthoLast.push(uLast);
      kept.push(r);
      if (kept.length === width) break;
    }
  }
  return { kept, ortho };
}

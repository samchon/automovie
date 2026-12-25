import { AutoMovieGeometrySparseQuadratic as Quadratic } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedSystem } from "./IBoundedSystem";
import type { IMassCscPlan } from "./IMassCscPlan";
import { buildBoundedSystem } from "./buildBoundedSystem";
import { prepareMassCsc } from "./prepareMassCsc";

/**
 * Solve an unboxed free-place feasibility check (`farthest = Infinity`) to certify whether
 * the bounded support region is genuinely empty over all of `R^2` or merely lies outside an
 * artificial bounding box around `about`.
 *
 * First attempts the minimum-norm free-place QP (`P = diag(1, 1, 0, ...)`). Whenever Clarabel
 * returns a reduced-accuracy or numerical status (`stalled`) instead of `solved`/`infeasible`
 * (e.g., an infeasible sliding contact whose force equations conflict independently of `(x, z)`),
 * falls back to the always-feasible, always-bounded Phase-I minimum-violation LP (`min t >= 0`
 * subject to `l - t <= A y <= u + t`), whose strictly positive optimal objective `t* > 1e-6`
 * gives an exact L1-normalized Farkas infeasibility certificate.
 *
 * @reference [S. Boyd and L. Vandenberghe, Convex Optimization (Cambridge University Press, 2004), §11.4.1](https://web.stanford.edu/~boyd/cvxbook/): Phase-I minimum-violation feasibility LP and Farkas infeasibility certification.
 */
export function findBoundedFeasiblePlace(
  question: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
  about: Vector,
  length: number,
):
  | { readonly type: "found"; readonly x: number; readonly z: number }
  | { readonly type: "empty" }
  | { readonly type: "stalled" } {
  const system: IBoundedSystem | null = buildBoundedSystem(
    question,
    about,
    length,
    Infinity,
  );
  if (system === null) return { type: "stalled" };
  const count: number = system.columns;
  const start: number[] = new Array<number>(count + 1);
  const index: number[] = new Array<number>(count);
  const value: number[] = new Array<number>(count);
  for (let col: number = 0; col < count; ++col) {
    start[col] = col;
    index[col] = col;
    value[col] = col < 2 ? 1 : 0;
  }
  start[count] = count;
  const hessian: Quadratic.IMatrix = {
    rows: count,
    columns: count,
    start,
    index,
    value,
  };
  const csc: IMassCscPlan = prepareMassCsc(
    system.rows,
    count,
    system.entryRows,
    system.entryCols,
    system.entryVals,
    system.entryCount,
  );
  const linear: number[] = new Array<number>(count).fill(0);
  const result: Quadratic.IResult = Quadratic.prepare({
    hessian,
    constraints: csc.matrix,
  }).solve({
    hessian,
    linear,
    constraints: csc.matrix,
    lower: system.lower,
    upper: system.upper,
  });
  if (result.success) {
    const px: number = result.value.x[0]! * length;
    const pz: number = result.value.x[1]! * length;
    if (Math.abs(px) < Infinity && Math.abs(pz) < Infinity)
      return { type: "found", x: px, z: pz };
  } else if (
    result.errors.some(({ quadraticStatus }) => quadraticStatus === "infeasible")
  ) {
    return { type: "empty" };
  }
  return solvePhaseOneFeasibility(system, csc.matrix, length);
}

/**
 * Solve the always-feasible, always-bounded Phase-I LP `min t` subject to `t >= 0`,
 * `a_i . y + t >= l_i` (for finite `l_i`), and `a_i . y - t <= u_i` (for finite `u_i`).
 */
function solvePhaseOneFeasibility(
  system: IBoundedSystem,
  origMatrix: Quadratic.IMatrix,
  length: number,
):
  | { readonly type: "found"; readonly x: number; readonly z: number }
  | { readonly type: "empty" }
  | { readonly type: "stalled" } {
  const n: number = system.columns;
  const tCol: number = n;
  const totalCols: number = n + 1;

  // Group original entries by row for building the split lower/upper Phase-I rows.
  const rowCounts: Int32Array = new Int32Array(system.rows);
  for (let k: number = 0; k < system.entryCount; ++k)
    rowCounts[system.entryRows[k]!] = rowCounts[system.entryRows[k]!]! + 1;
  const rowOffsets: Int32Array = new Int32Array(system.rows + 1);
  for (let r: number = 0; r < system.rows; ++r)
    rowOffsets[r + 1] = rowOffsets[r]! + rowCounts[r]!;
  const cursor: Int32Array = rowOffsets.slice(0, system.rows);
  const byRowCol: Int32Array = new Int32Array(system.entryCount);
  const byRowVal: Float64Array = new Float64Array(system.entryCount);
  for (let k: number = 0; k < system.entryCount; ++k) {
    const r: number = system.entryRows[k]!;
    const pos: number = cursor[r]!;
    byRowCol[pos] = system.entryCols[k]!;
    byRowVal[pos] = system.entryVals[k]!;
    cursor[r] = pos + 1;
  }

  let phaseRows: number = 1; // row 0: t >= 0
  let phaseEntries: number = 1;
  for (let r: number = 0; r < system.rows; ++r) {
    const len: number = rowOffsets[r + 1]! - rowOffsets[r]!;
    if (system.lower[r]! > -Infinity) {
      ++phaseRows;
      phaseEntries += len + 1;
    }
    if (system.upper[r]! < Infinity) {
      ++phaseRows;
      phaseEntries += len + 1;
    }
  }

  const pEntryRows: Int32Array = new Int32Array(phaseEntries);
  const pEntryCols: Int32Array = new Int32Array(phaseEntries);
  const pEntryVals: Float64Array = new Float64Array(phaseEntries);
  const pLower: number[] = new Array<number>(phaseRows);
  const pUpper: number[] = new Array<number>(phaseRows);

  pEntryRows[0] = 0;
  pEntryCols[0] = tCol;
  pEntryVals[0] = 1;
  pLower[0] = 0;
  pUpper[0] = Infinity;

  let outRow: number = 1;
  let outPos: number = 1;
  for (let r: number = 0; r < system.rows; ++r) {
    const begin: number = rowOffsets[r]!;
    const end: number = rowOffsets[r + 1]!;
    const lo: number = system.lower[r]!;
    const hi: number = system.upper[r]!;
    if (lo > -Infinity) {
      for (let p: number = begin; p < end; ++p) {
        pEntryRows[outPos] = outRow;
        pEntryCols[outPos] = byRowCol[p]!;
        pEntryVals[outPos] = byRowVal[p]!;
        ++outPos;
      }
      pEntryRows[outPos] = outRow;
      pEntryCols[outPos] = tCol;
      pEntryVals[outPos] = 1;
      ++outPos;
      pLower[outRow] = lo;
      pUpper[outRow] = Infinity;
      ++outRow;
    }
    if (hi < Infinity) {
      for (let p: number = begin; p < end; ++p) {
        pEntryRows[outPos] = outRow;
        pEntryCols[outPos] = byRowCol[p]!;
        pEntryVals[outPos] = byRowVal[p]!;
        ++outPos;
      }
      pEntryRows[outPos] = outRow;
      pEntryCols[outPos] = tCol;
      pEntryVals[outPos] = -1;
      ++outPos;
      pLower[outRow] = -Infinity;
      pUpper[outRow] = hi;
      ++outRow;
    }
  }

  const hStart: number[] = new Array<number>(totalCols + 1);
  const hIndex: number[] = new Array<number>(totalCols);
  const hValue: number[] = new Array<number>(totalCols).fill(0);
  for (let col: number = 0; col < totalCols; ++col) {
    hStart[col] = col;
    hIndex[col] = col;
  }
  hStart[totalCols] = totalCols;
  const hessian: Quadratic.IMatrix = {
    rows: totalCols,
    columns: totalCols,
    start: hStart,
    index: hIndex,
    value: hValue,
  };
  const csc: IMassCscPlan = prepareMassCsc(
    phaseRows,
    totalCols,
    pEntryRows,
    pEntryCols,
    pEntryVals,
    phaseEntries,
  );
  const linear: number[] = new Array<number>(totalCols).fill(0);
  linear[tCol] = 1;
  const solved: Quadratic.IResult = Quadratic.prepare({
    hessian,
    constraints: csc.matrix,
  }).solve({
    hessian,
    linear,
    constraints: csc.matrix,
    lower: pLower,
    upper: pUpper,
  });
  if (!solved.success) return { type: "stalled" };
  const tStar: number = solved.value.x[tCol]!;
  // Optimal violation strictly above interior-point tolerance certifies Farkas infeasibility.
  if (tStar > PHASE_ONE_EMPTY) return { type: "empty" };
  if (tStar <= PHASE_ONE_FEASIBLE) {
    const raw: readonly number[] = solved.value.x;
    const px: number = raw[0]! * length;
    const pz: number = raw[1]! * length;
    if (
      Math.abs(px) < Infinity &&
      Math.abs(pz) < Infinity &&
      verifyPrimal(origMatrix, raw, system.lower, system.upper)
    )
      return { type: "found", x: px, z: pz };
  }
  return { type: "stalled" };
}

function verifyPrimal(
  matrix: Quadratic.IMatrix,
  x: readonly number[],
  lower: readonly number[],
  upper: readonly number[],
): boolean {
  const ax: Float64Array = new Float64Array(matrix.rows);
  const rowNormSq: Float64Array = new Float64Array(matrix.rows);
  const { start, index, value } = matrix;
  for (let col: number = 0; col < matrix.columns; ++col) {
    const xVal: number = x[col]!;
    if (!(Math.abs(xVal) < Infinity)) return false;
    for (let at: number = start[col]!; at < start[col + 1]!; ++at) {
      const r: number = index[at]!;
      const a: number = value[at]!;
      rowNormSq[r] = rowNormSq[r]! + a * a;
      if (xVal !== 0) ax[r] = ax[r]! + a * xVal;
    }
  }
  for (let r: number = 0; r < matrix.rows; ++r) {
    const v: number = ax[r]!;
    const lo: number = lower[r]!;
    const hi: number = upper[r]!;
    const rowNorm: number = Math.sqrt(rowNormSq[r]!);
    const boundScale: number = Math.max(
      lo > -Infinity ? Math.abs(lo) : 0,
      hi < Infinity ? Math.abs(hi) : 0,
    );
    const tol: number =
      rowNorm > 1e-12 ? 1e-7 * Math.max(rowNorm, boundScale) : 1e-12;
    if (!(v >= lo - tol && v <= hi + tol)) return false;
  }
  return true;
}

/** Minimum Phase-I violation (dimensionless scaled residual) certifying global infeasibility. */
const PHASE_ONE_EMPTY: number = 1e-6;

/** Maximum Phase-I violation (dimensionless scaled residual) accepting a feasible witness. */
const PHASE_ONE_FEASIBLE: number = 1e-9;

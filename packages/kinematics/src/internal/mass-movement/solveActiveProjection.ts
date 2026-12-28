import {
  AutoMovieGeometryMath,
  type AutoMovieGeometrySparseQuadratic as Quadratic,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IActiveProjectionState } from "./IActiveProjectionState";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedProjection } from "./IBoundedProjection";
import type { IBoundedValues } from "./IBoundedValues";
import type { ILevelPoint } from "./ILevelPoint";
import { measureSupportError } from "./measureSupportError";
import { projectContactBlocks } from "./projectContactBlocks";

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
 * change, borderline distance, or any failed check so the caller falls
 * back deterministically to Clarabel.
 */
export function solveActiveProjection(
  question: IBearingQuestion,
  line: ILevelPoint,
  about: Vector,
  length: number,
  targetX: number,
  targetZ: number,
  system: IBoundedValues,
  matrix: Quadratic.IMatrix,
  state: IActiveProjectionState,
): {
  readonly result: IBoundedProjection;
  readonly nextState: IActiveProjectionState;
} | null {
  const { columns, rows, start, index } = matrix;
  if (columns < 2 || state.prevX.length !== columns) return null;
  const active: Int8Array = new Int8Array(rows);
  const face = state.face && sameMatrix(state.face.matrix, matrix)
    ? state.face : undefined;
  const sizes: IRowSizes = face?.sizes ?? measureRows(matrix);
  function attempt(base: Float64Array, fixed: Uint8Array | null) {
    const { x, rows, sides, bounds, dual, basis } = projectContactBlocks(
      system,
      matrix,
      base,
      targetX,
      targetZ,
      active,
      fixed,
      face?.basis,
    );
    const ax: Float64Array = multiply(matrix, x);
    const result: IBoundedProjection | null = verifyFiveChecks(
      question,
      line,
      about,
      length,
      targetX,
      targetZ,
      system,
      matrix,
      sizes,
      x,
      ax,
      rows,
      sides,
      bounds,
      dual,
    );
    return {
      x,
      ax,
      hit: result && {
        result,
        nextState: {
          ...state,
          prevX: x,
          face: face?.basis === basis ? face : {
            matrix: face?.matrix ?? { ...matrix, value: matrix.value.slice() },
            sizes,
            basis,
          },
        },
      },
    };
  }

  if (!state.interior) {
    if (!state.activeRows.length) return null;
    for (let i: number = 0; i < state.activeRows.length; ++i) {
      const r: number = state.activeRows[i]!;
      const side: -1 | 1 = state.activeSides[i]!;
      const bound: number = side === 1 ? system.upper[r]! : system.lower[r]!;
      if (Math.abs(bound) < Infinity) active[r] = side;
    }
    return attempt(state.prevX, null).hit;
  }

  // Freeze unloaded corners only when the contact permits a zero force.
  const fixed: Uint8Array = new Uint8Array(columns);
  const optional: Uint8Array = new Uint8Array(system.corners.length);
  let frozen: number = 0;
  for (let i: number = 0; i < system.corners.length; ++i) {
    const { first, normal, contact } = system.corners[i]!;
    const { force, share, pull, passes } = question.contacts[contact]!;
    if (
      force !== null || share !== null || (pull ?? 0) !== 0 ||
      (passes && (passes.least > 0 || passes.most < 0))
    ) continue;
    optional[i] = 1;
    const end: number = first + (normal ? 1 : 3);
    let squared: number = 0;
    for (let j: number = first; j < end; ++j)
      squared += state.prevX[j]! * state.prevX[j]!;
    // Squared normalized force below Clarabel's interior-point zero-force noise band.
    if (squared <= UNLOADED_CORNER_SQUARED_FLOOR) {
      fixed.fill(1, first, end);
      ++frozen;
    }
  }

  let base: Float64Array = state.prevX;
  let full: { readonly x: Float64Array; readonly ax: Float64Array } | null = null;
  for (
    let pass: number = 0;
    pass < MAX_CORNER_FREEZE_PASSES && frozen < system.corners.length;
    ++pass
  ) {
    const { x, ax, hit } = attempt(base, fixed);
    if (hit) return hit;
    if (frozen === 0) full = { x, ax };
    const before: number = frozen;
    for (let i: number = 0; i < system.corners.length; ++i) {
      const { first, normal } = system.corners[i]!;
      if (!optional[i] || fixed[first]) continue;
      const end: number = first + (normal ? 1 : 3);
      for (let at: number = start[first]!; at < start[end]!; ++at) {
        const r: number = index[at]!;
        const lo: number = system.lower[r]!;
        const hi: number = system.upper[r]!;
        if (lo === hi) continue;
        // Ignore binary64 rounding noise when deciding whether to drop a corner.
        if (
          ax[r]! < lo - CORNER_DROP_NOISE * Math.max(1, Math.abs(lo)) ||
          ax[r]! > hi + CORNER_DROP_NOISE * Math.max(1, Math.abs(hi))
        ) {
          fixed.fill(1, first, end);
          ++frozen;
          break;
        }
      }
    }
    if (frozen === before) break;
    base = x;
  }

  fixed.fill(0);
  if (full === null) {
    const { x, ax, hit } = attempt(state.prevX, fixed);
    if (hit) return hit;
    full = { x, ax };
  }
  // Polish only inequalities missed within the interior-point rounding band.
  let polish: boolean = false;
  for (let r: number = 0; r < rows; ++r) {
    const lo: number = system.lower[r]!;
    const hi: number = system.upper[r]!;
    if (lo === hi) continue;
    const v: number = full.ax[r]!;
    if (v < lo && lo - v <= POLISH_BAND * Math.max(1, Math.abs(lo))) active[r] = -1;
    if (v > hi && v - hi <= POLISH_BAND * Math.max(1, Math.abs(hi))) active[r] = 1;
    if (active[r]) polish = true;
  }
  return polish ? attempt(full.x, fixed).hit : null;
}

/** The greatest entry of each row, and its length. */
/** The immutable CSC plan identifies the ordered slots, never their values. */
function sameMatrix(a: Quadratic.IMatrix, b: Quadratic.IMatrix): boolean {
  if (a.start !== b.start || a.index !== b.index || a.rows !== b.rows ||
      a.columns !== b.columns || a.value.length !== b.value.length) return false;
  for (let at = 0; at < a.value.length; ++at)
    if (!Object.is(a.value[at], b.value[at])) return false;
  return true;
}

interface IRowSizes {
  readonly most: Float64Array;
  readonly length: Float64Array;
}

/** Measure the rows of a matrix, which every attempt on it shares. */
function measureRows(
  { rows, columns, start, index, value }: Quadratic.IMatrix,
): IRowSizes {
  const most: Float64Array = new Float64Array(rows);
  const end: number = start[columns]!;
  for (let at: number = 0; at < end; ++at)
    most[index[at]!] = Math.max(most[index[at]!]!, Math.abs(value[at]!));
  const length: Float64Array = new Float64Array(rows);
  for (let at: number = 0; at < end; ++at) {
    const row: number = index[at]!;
    if (most[row] === 0) continue;
    const share: number = value[at]! / most[row]!;
    length[row] = length[row]! + share * share;
  }
  for (let row: number = 0; row < rows; ++row)
    length[row] = most[row]! * Math.sqrt(length[row]!);
  return { most, length };
}

function multiply(
  { rows, columns, start, index, value }: Quadratic.IMatrix,
  x: Float64Array,
): Float64Array {
  const ax: Float64Array = new Float64Array(rows);
  for (let col: number = 0; col < columns; ++col) {
    if (x[col] === 0) continue;
    for (let at: number = start[col]!; at < start[col + 1]!; ++at)
      ax[index[at]!] = ax[index[at]!]! + value[at]! * x[col]!;
  }
  return ax;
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
  system: IBoundedValues,
  matrix: Quadratic.IMatrix,
  sizes: IRowSizes,
  x: Float64Array,
  ax: Float64Array,
  basisRows: readonly number[],
  basisSides: readonly (-1 | 0 | 1)[],
  basisBounds: readonly number[],
  yRaw: readonly number[],
): IBoundedProjection | null {
  const n: number = matrix.columns;
  const m: number = matrix.rows;
  const k: number = basisRows.length;

  // Check 1a: Full row-normalized primal feasibility across all `m` original rows
  // (including every equality row omitted by row-rank filtering — catches augmented RHS
  // inconsistencies and near-singular rows without masking residual behind a `1` floor).
  const { start, index, value } = matrix;
  let rowViolSum: number = 0;
  for (let r: number = 0; r < m; ++r) {
    const v: number = ax[r]!;
    const lo: number = system.lower[r]!;
    const hi: number = system.upper[r]!;
    const mVal: number = sizes.most[r]!;
    const boundScale: number = Math.max(
      lo > -Infinity ? Math.abs(lo) : 0,
      hi < Infinity ? Math.abs(hi) : 0,
    );
    if (mVal === 0) {
      if (lo <= ZERO_ROW_FLOOR && hi >= -ZERO_ROW_FLOOR) continue;
      return null;
    }
    if (mVal < ROW_NORM_UNDERFLOW_FLOOR) return null;
    const rowNorm: number = sizes.length[r]!;
    const geomScale: number = Math.max(rowNorm, boundScale);
    const tol: number = PRIMAL_FEASIBILITY_TOL * geomScale;
    // A large correction can overflow a row even opposite an open bound.
    if (AutoMovieGeometryMath.overflowsBinary64(v) || tol === Infinity)
      return null;
    const inside = v >= lo - tol && v <= hi + tol;
    if (!inside) return null;
    const viol: number = v < lo ? lo - v : v > hi ? v - hi : 0;
    if (viol > 0) rowViolSum += viol / rowNorm;
  }

  // Check 1b: Exact original unscaled 6D wrench equilibrium and induced positional error in metres.
  const px: number = x[0]! * length;
  const pz: number = x[1]! * length;
  // Restoring the length unit can overflow the coordinates.
  if (
    AutoMovieGeometryMath.overflowsBinary64(px) ||
    AutoMovieGeometryMath.overflowsBinary64(pz)
  )
    return null;
  const posErr = measureSupportError(
    question,
    about,
    length,
    system,
    x,
    px,
    pz,
    rowViolSum,
  );
  if (posErr === null) return null;

  // Check 2: Dual sign feasibility (strictly sign-valid `yDual`).
  let maxAbsY: number = 0;
  for (let i: number = 0; i < k; ++i) {
    const ay: number = Math.abs(yRaw[i]!);
    // The dual solve can overflow on a nearly dependent row.
    if (ay === Infinity) return null;
    if (ay > maxAbsY) maxAbsY = ay;
  }
  const dualScale: number = Math.max(
    1,
    Math.abs(targetX),
    Math.abs(targetZ),
    maxAbsY,
  );
  const dualSignTol: number = DUAL_SIGN_TOL * dualScale;
  const yDual: Float64Array = new Float64Array(k);
  const byRow: Float64Array = new Float64Array(m);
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
    byRow[basisRows[i]!] = yDual[i]!;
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
    if (k > 0)
      for (let at: number = start[j]!; at < start[j + 1]!; ++at)
        aty += value[at]! * byRow[index[at]!]!;
    const cj: number = j === 0 ? -targetX : j === 1 ? -targetZ : 0;
    const hjx: number = j < 2 ? x[j]! : 0;
    if (j === 0) w0 = cj + aty;
    else if (j === 1) w1 = cj + aty;
    const resid: number = Math.abs(hjx + cj + aty);
    const colTol: number =
      (j < 2 ? STATIONARITY_PLACE_TOL : STATIONARITY_FORCE_TOL) * statScale;
    if (resid <= colTol) continue;
    return null;
  }

  // Check 4: Complementarity on all active inequality rows.
  const t2: number = targetX * targetX + targetZ * targetZ;
  const objScale: number = Math.max(1, t2, x[0]! * x[0]! + x[1]! * x[1]!);
  for (let i: number = 0; i < k; ++i) {
    if (basisSides[i] === 0) continue;
    const r: number = basisRows[i]!;
    const bound: number = basisBounds[i]!;
    const gap: number = ax[r]! - bound;
    const rowScale: number = Math.max(1, Math.abs(bound));
    if (
      Math.abs(gap) <= COMPLEMENTARITY_GAP_TOL * rowScale &&
      Math.abs(yDual[i]! * gap) <= COMPLEMENTARITY_PRODUCT_TOL * objScale
    )
      continue;
    return null;
  }

  // Check 5: Primal/dual objective & distance enclosure strictly within tolerance.
  const primalObj: number =
    0.5 * (x[0]! * x[0]! + x[1]! * x[1]!) -
    targetX * x[0]! -
    targetZ * x[1]!;
  let linearDual: number = 0;
  for (let i: number = 0; i < k; ++i) linearDual += yDual[i]! * basisBounds[i]!;
  const dualObj: number = -0.5 * (w0 * w0 + w1 * w1) - linearDual;
  // Squaring a large position can overflow either objective.
  if (AutoMovieGeometryMath.overflowsBinary64(primalObj) ||
    AutoMovieGeometryMath.overflowsBinary64(dualObj)) return null;
  const agree = Math.abs(primalObj - dualObj) <= DUALITY_GAP_TOL * objScale;
  if (!agree) return null;

  const dx: number = px - (line.x - about.x);
  const dz: number = pz - (line.z - about.z);
  const dHigh: number = AutoMovieGeometryMath.hypot(dx, dz);
  const dLowSq: number = Math.max(0, 2 * dualObj + t2);
  const dLow: number = Math.sqrt(dLowSq) * length;
  // Returning to metres can overflow either distance.
  if (dHigh === Infinity || dLow === Infinity) return null;

  const scale: number = Math.max(
    length,
    AutoMovieGeometryMath.hypot(line.x - about.x, line.z - about.z),
  );
  // Strictly preserve `question.near` AND bound induced positional error `posErr`
  // in metres so large-coordinate moment residuals (e.g. `x = ±65536`, `target = 2^-15`,
  // `near = 1e-6`) never falsely certify `0` or an inaccurate distance.
  const distTol: number = Math.max(
    question.near,
    DISTANCE_ENCLOSURE_SHARE * dHigh,
  );
  const close = Math.abs(dHigh - dLow) <= distTol;
  if (!close) return null;

  if (dHigh <= question.near) {
    return dHigh + posErr <= question.near
      ? { type: "certified", reserve: 0 }
      : null;
  }
  const clearOutside: number = Math.max(
    question.near,
    CLEAR_OUTSIDE_SHARE * scale,
  );
  if (
    dLow > clearOutside &&
    dHigh > clearOutside &&
    posErr <= INDUCED_ERROR_SHARE * dHigh &&
    dHigh - posErr > question.near
  )
    return { type: "certified", reserve: -dHigh };
  return null;
}

/**
 * Dimensionless squared normalized force threshold `(1e-6)²` below Clarabel's interior-point
 * zero-force noise floor (total wrench scale = 1, valid across all body masses and rig scales).
 * Failing to freeze only falls through to unfreezed projection or Clarabel.
 */
const UNLOADED_CORNER_SQUARED_FLOOR: number = 1e-12;

/**
 * Iteration cap on optional-corner freezing passes for interior warm-starts (dimensionless count,
 * valid across all rig scales). Upon reaching the cap, the solver attempts an unfreezed polish
 * and then falls back deterministically to Clarabel.
 */
const MAX_CORNER_FREEZE_PASSES: number = 6;

/**
 * Dimensionless normalized constraint rounding noise floor (`~4500 * Number.EPSILON`) used to
 * ignore floating-point drift when testing whether an optional corner breaches an inequality.
 */
const CORNER_DROP_NOISE: number = 1e-12;

/**
 * Dimensionless Clarabel interior-point inequality polish band in normalized constraint units,
 * selecting nearly active facets for active-set polishing before falling back to Clarabel.
 */
const POLISH_BAND: number = 1e-6;

/**
 * Dimensionless binary64 rounding floor (`50 * Number.EPSILON`) on scaled bounds of an identically
 * zero constraint row (valid across all rig scales since system bounds are normalized by total load).
 */
const ZERO_ROW_FLOOR: number = 50 * Number.EPSILON;

/**
 * Dimensionless IEEE-754 binary64 normal-number floor above `Number.MIN_VALUE` (~2.225e-308) with
 * ~18 decades of headroom so `rowNorm` and `viol / rowNorm` stay normal without underflow/overflow.
 */
const ROW_NORM_UNDERFLOW_FLOOR: number = 1e-290;

/**
 * Dimensionless relative primal feasibility ceiling for KKT Check 1a against `max(rowNorm, boundScale)`.
 * Tighter than Clarabel's ~1e-7 stopping tolerance; any miss returns `null` to fall back to Clarabel.
 */
const PRIMAL_FEASIBILITY_TOL: number = 1e-9;

/**
 * Dimensionless relative dual sign noise ceiling for KKT Check 2 against `dualScale`; multipliers
 * within this noise band on the wrong side of zero are clamped to exact `0` before Check 3.
 */
const DUAL_SIGN_TOL: number = 1e-9;

/**
 * Dimensionless relative KKT stationarity ceiling (`H x + c + A_B^T y = 0`) on the two normalized
 * position columns (Check 3), valid across all rig scales because positions are normalized by `length`.
 */
const STATIONARITY_PLACE_TOL: number = 1e-8;

/**
 * Dimensionless relative KKT stationarity ceiling on normalized contact-force columns (Check 3).
 */
const STATIONARITY_FORCE_TOL: number = 1e-9;

/**
 * Dimensionless relative active-inequality gap ceiling for KKT Check 4 against `max(1, |bound|)`.
 */
const COMPLEMENTARITY_GAP_TOL: number = 1e-7;

/**
 * Dimensionless relative complementarity product `|y_i * gap_i|` ceiling for KKT Check 4 against `objScale`.
 */
const COMPLEMENTARITY_PRODUCT_TOL: number = 1e-8;

/**
 * Dimensionless relative primal-dual objective gap ceiling certifying strong duality in KKT Check 5.
 */
const DUALITY_GAP_TOL: number = 1e-7;

/**
 * Dimensionless relative upper/lower distance enclosure share (`1 ppm` of `dHigh`) paired with
 * declared `question.near` in metres; preserves `question.near` while tolerating binary64 rounding
 * on large distances.
 */
const DISTANCE_ENCLOSURE_SHARE: number = 1e-6;

/**
 * Dimensionless separation share of `scale = max(length, |target - about|)` paired with declared
 * `question.near`, matching `prepareBoundedSupportSolver` so borderline points defer to Clarabel.
 */
const CLEAR_OUTSIDE_SHARE: number = 1e-5;

/**
 * Dimensionless relative ceiling (`0.01%` of `dHigh`) on wrench-induced positional error `posErr`
 * required to certify a negative reserve without falling back to Clarabel.
 */
const INDUCED_ERROR_SHARE: number = 1e-4;

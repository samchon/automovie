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
  const sizes: IRowSizes = measureRows(matrix);
  function attempt(base: Float64Array, fixed: Uint8Array | null) {
    const { x, rows, sides, bounds, dual } = projectContactBlocks(
      system,
      matrix,
      base,
      targetX,
      targetZ,
      active,
      fixed,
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
      hit: result && { result, nextState: { ...state, prevX: x } },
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
    // Squared force below the interior-point noise level of 1e-6.
    if (squared <= 1e-12) {
      fixed.fill(1, first, end);
      ++frozen;
    }
  }

  let base: Float64Array = state.prevX;
  let full: { readonly x: Float64Array; readonly ax: Float64Array } | null = null;
  for (let pass: number = 0; pass < 6 && frozen < system.corners.length; ++pass) {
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
        // Ignore rounding noise when deciding whether to drop a corner.
        if (
          ax[r]! < lo - 1e-12 * Math.max(1, Math.abs(lo)) ||
          ax[r]! > hi + 1e-12 * Math.max(1, Math.abs(hi))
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
    if (v < lo && lo - v <= 1e-6 * Math.max(1, Math.abs(lo))) active[r] = -1;
    if (v > hi && v - hi <= 1e-6 * Math.max(1, Math.abs(hi))) active[r] = 1;
    if (active[r]) polish = true;
  }
  return polish ? attempt(full.x, fixed).hit : null;
}

/** The greatest entry of each row, and its length. */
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
      // Dimensionless binary64 zero-row feasibility floor (~50 * EPSILON) on scaled bounds.
      if (lo <= 1e-14 && hi >= -1e-14) continue;
      return null;
    }
    // IEEE 754 binary64 subnormal safety floor (`1e-290`) preventing underflow in `rowNorm`.
    if (mVal < 1e-290) return null;
    const rowNorm: number = sizes.length[r]!;
    const geomScale: number = Math.max(rowNorm, boundScale);
    // Dimensionless binary64 active-set primal feasibility ceiling (1e-9 of scaled row/bound norm).
    const tol: number = 1e-9 * geomScale;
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
  // Dimensionless binary64 dual sign feasibility tolerance (1e-9 of scaled dual norm).
  const dualSignTol: number = 1e-9 * dualScale;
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
    // Dimensionless binary64 KKT stationarity tolerance (1e-8 on position cols, 1e-9 on force cols).
    const colTol: number = (j < 2 ? 1e-8 : 1e-9) * statScale;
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
    // Dimensionless active-row gap (1e-7) and complementarity product (1e-8) ceilings relative to row/objective scale.
    if (
      Math.abs(gap) <= 1e-7 * rowScale &&
      Math.abs(yDual[i]! * gap) <= 1e-8 * objScale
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
  // Dimensionless 1e-7 relative primal-dual objective gap ceiling certifying strong duality.
  // Squaring a large position can overflow either objective.
  if (AutoMovieGeometryMath.overflowsBinary64(primalObj) ||
    AutoMovieGeometryMath.overflowsBinary64(dualObj)) return null;
  const agree = Math.abs(primalObj - dualObj) <= 1e-7 * objScale;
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
  const distTol: number = Math.max(question.near, 1e-6 * dHigh);
  const close = Math.abs(dHigh - dLow) <= distTol;
  if (!close) return null;

  if (dHigh <= question.near) {
    return dHigh + posErr <= question.near
      ? { type: "certified", reserve: 0 }
      : null;
  }
  // Certify negative reserve only when outside max(near, 1e-5 * scale) (dimensionless separation
  // margin) and induced positional error is <= 1e-4 of `dHigh` (0.01% relative).
  const clearOutside: number = Math.max(question.near, 1e-5 * scale);
  if (
    dLow > clearOutside &&
    dHigh > clearOutside &&
    posErr <= 1e-4 * dHigh &&
    dHigh - posErr > question.near
  )
    return { type: "certified", reserve: -dHigh };
  return null;
}

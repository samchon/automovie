import {
  AutoMovieGeometryMath,
  type AutoMovieGeometrySparseQuadratic as Quadratic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IActiveProjectionState } from "./IActiveProjectionState";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedProjection } from "./IBoundedProjection";
import type { IBoundedValues } from "./IBoundedValues";
import type { ILevelPoint } from "./ILevelPoint";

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
      system, matrix, base, targetX, targetZ, active, fixed,
    );
    const ax: Float64Array = multiply(matrix, x);
    const result: IBoundedProjection | null = verifyFiveChecks(
      question, line, about, length, targetX, targetZ, system, matrix, sizes,
      x, ax, rows, sides, bounds, dual,
    );
    return { x, ax, hit: result && { result, nextState: { ...state, prevX: x } } };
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
function measureRows({ rows, columns, start, index, value }: Quadratic.IMatrix): IRowSizes {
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
  for (let row: number = 0; row < rows; ++row) length[row] = most[row]! * Math.sqrt(length[row]!);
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
  for (let col: number = 0; col < n; ++col)
    if (!(Math.abs(x[col]!) < Infinity)) return null;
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
      if (!(0 >= lo - 1e-14 && 0 <= hi + 1e-14)) return null;
      continue;
    }
    // IEEE 754 binary64 subnormal safety floor (`1e-290`) preventing underflow in `rowNorm`.
    if (mVal < 1e-290) return null;
    const rowNorm: number = sizes.length[r]!;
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
  system: IBoundedValues,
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

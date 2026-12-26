import {
  AutoMovieGeometryDenseLinearAlgebraOperations as Dense,
  AutoMovieGeometryMath,
  AutoMovieGeometrySparseQuadratic as Quadratic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { FRICTION_EDGES } from "./FRICTION_EDGES";
import type { IActiveProjectionState } from "./IActiveProjectionState";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedProjection } from "./IBoundedProjection";
import type { IBoundedReach } from "./IBoundedReach";
import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import type { IBoundedSystem } from "./IBoundedSystem";
import type { ILevelPoint } from "./ILevelPoint";
import type { IMassCscPlan } from "./IMassCscPlan";
import type { IMassSolution } from "./IMassSolution";
import { buildBoundedSystem } from "./buildBoundedSystem";
import { certifyTwoPointSupport } from "./certifyTwoPointSupport";
import { extractActiveProjection } from "./extractActiveProjection";
import { isLimitedContact } from "./isLimitedContact";
import { prepareMassCsc } from "./prepareMassCsc";
import { solveActiveProjection } from "./solveActiveProjection";

/** Inscribed circle factor of the regular friction pyramid (`cos(pi / FRICTION_EDGES)`). */
const PYRAMID_INRADIUS: number = AutoMovieGeometryMath.cos(
  Math.PI / FRICTION_EDGES,
);

/**
 * Prepare a closure-owned bounded-support solver with reusable CSC scatter plans and
 * symbolic `Quadratic.prepare` factorizations across feasibility, projection, and outline queries.
 *
 * - Direct call `(question, line) => boolean`: 1-LP single-point feasibility check.
 * - `.project(question, line)`: 1-QP squared-distance projection onto the bounded support region
 *   over free place variables `(x, z)` for limited contacts with `exact = false`, using a
 *   closure-local chronological active-basis warm start verified by all five KKT certificates
 *   before falling back deterministically to Clarabel.
 * - `.search(question, about, length, farthest, witnesses)`: directional LP search reusing the
 *   prepared directional symbolic pattern across consecutive loads with matching contact topology.
 */
export function prepareBoundedSupportSolver(): IBoundedSupportSolver {
  const feasibilitySlot: IPreparedMassSlot = createSlot();
  const projectionSlot: IPreparedMassSlot = createSlot();
  const directionalSlot: IPreparedMassSlot = createSlot();

  function testFeasible(
    question: IBearingQuestion,
    line: ILevelPoint,
  ): boolean {
    const { contacts, height } = question;
    const allCorners: readonly Vector[] = contacts.flatMap(
      (contact) => contact.corners,
    );
    if (allCorners.length === 0) return false;
    const about: Vector = { x: line.x, y: height, z: line.z };
    const length: number =
      Math.max(...allCorners.map((corner) => V.distance(corner, about))) || 1;
    // Exact 0-LP closed-form witness for 2 distinct unrestricted point contacts.
    if (allCorners.length === 2 && certifyTwoPointSupport(question, about, length))
      return true;
    if (feasibilitySlot.prevFeasible !== null) {
      const warm: Float64Array | null = tryWarmFeasible(
        question,
        about,
        length,
        feasibilitySlot.prevFeasible,
      );
      if (warm !== null) {
        feasibilitySlot.prevFeasible = warm;
        return true;
      }
    }
    const system: IBoundedSystem | null = buildBoundedSystem(
      question,
      about,
      length,
      null,
    );
    if (system === null) {
      feasibilitySlot.prevFeasible = null;
      return false;
    }
    const ready: IReadyMassSlot = syncSlot(feasibilitySlot, system, 0);
    ready.linear.fill(0);
    const result: Quadratic.IResult = ready.prepared.solve({
      hessian: ready.hessian,
      linear: ready.linear,
      constraints: ready.csc.matrix,
      lower: system.lower,
      upper: system.upper,
    });
    if (!result.success) {
      feasibilitySlot.prevFeasible = null;
      return false;
    }
    feasibilitySlot.prevFeasible = extractCornerForces(system, result.value.x);
    return true;
  }

  function project(
    question: IBearingQuestion,
    line: ILevelPoint,
  ): IBoundedProjection {
    const { contacts, height, near } = question;
    const allCorners: readonly Vector[] = contacts.flatMap(
      (contact) => contact.corners,
    );
    if (allCorners.length === 0) return { type: "fallback" };
    const about: Vector = { ...V.mean(allCorners), y: height };
    const length: number =
      Math.max(...allCorners.map((corner) => V.distance(corner, about))) || 1;
    const targetX: number = (line.x - about.x) / length;
    const targetZ: number = (line.z - about.z) / length;
    if (
      !(Math.abs(targetX) < MAX_TARGET) ||
      !(Math.abs(targetZ) < MAX_TARGET)
    )
      return { type: "fallback" };
    // Solve unboxed (farthest = Infinity): the squared-distance objective is strictly convex
    // and coercive in `(x, z)`, so infeasibility certifies global emptiness over all of R^2
    // without artificial box cutoffs.
    const system: IBoundedSystem | null = buildBoundedSystem(
      question,
      about,
      length,
      Infinity,
    );
    if (system === null) return { type: "fallback" };
    const ready: IReadyMassSlot = syncSlot(projectionSlot, system, 1);
    if (projectionSlot.active !== null) {
      const hit = solveActiveProjection(
        question,
        line,
        about,
        length,
        targetX,
        targetZ,
        system,
        ready.csc.matrix,
        projectionSlot.active,
      );
      if (hit !== null) {
        projectionSlot.active = hit.nextState;
        return hit.result;
      }
    }
    ready.linear.fill(0);
    ready.linear[0] = -targetX;
    ready.linear[1] = -targetZ;
    const result: Quadratic.IResult = ready.prepared.solve({
      hessian: ready.hessian,
      linear: ready.linear,
      constraints: ready.csc.matrix,
      lower: system.lower,
      upper: system.upper,
    });
    if (!result.success) {
      projectionSlot.active = null;
      const empty: boolean = result.errors.some(
        ({ quadraticStatus }) => quadraticStatus === "infeasible",
      );
      return empty ? { type: "empty" } : { type: "fallback" };
    }
    const raw: readonly number[] = result.value.x;
    const px: number = raw[0]! * length;
    const pz: number = raw[1]! * length;
    if (!(Math.abs(px) < Infinity) || !(Math.abs(pz) < Infinity)) {
      projectionSlot.active = null;
      return { type: "fallback" };
    }
    const rowViolSum: number | null = verifyPrimalFeasible(
      ready.csc.matrix,
      raw,
      system.lower,
      system.upper,
    );
    if (rowViolSum === null) {
      projectionSlot.active = null;
      return { type: "fallback" };
    }
    const posErr: number | null = measureColdPosErr(
      question,
      about,
      length,
      system,
      raw,
      px,
      pz,
      rowViolSum,
    );
    if (posErr === null) {
      projectionSlot.active = null;
      return { type: "fallback" };
    }
    const dx: number = px - (line.x - about.x);
    const dz: number = pz - (line.z - about.z);
    const dist: number = AutoMovieGeometryMath.hypot(dx, dz);
    if (!(dist < Infinity)) {
      projectionSlot.active = null;
      return { type: "fallback" };
    }
    // Strictly preserve `near` AND bound induced positional error `posErr` in metres:
    // never widen the zero band with target magnitude or large-coordinate moment slack.
    // If Clarabel stops slightly above `near` (within its ~1e-7 interior-point tolerance)
    // or with `posErr` exceeding `near - dist`, test exact feasibility at `(targetX, targetZ)`
    // via the 5-check interior equality projection (which also enforces `posErr <= near`).
    if (dist + posErr <= near) {
      projectionSlot.active = extractActiveProjection(
        ready.csc.matrix,
        raw,
        system.lower,
        system.upper,
        true,
      );
      return { type: "certified", reserve: 0 };
    }
    const scale: number = Math.max(
      length,
      AutoMovieGeometryMath.hypot(line.x - about.x, line.z - about.z),
    );
    // Probe exact interior active-set feasibility whenever cold LP stops within declared `near`
    // or within 1e-7 * scale (dimensionless Clarabel interior-point stopping margin).
    if (dist <= Math.max(near, 1e-7 * scale)) {
      const exactInterior = extractActiveProjection(
        ready.csc.matrix,
        raw,
        system.lower,
        system.upper,
        true,
      );
      if (exactInterior !== null) {
        const hit = solveActiveProjection(
          question,
          line,
          about,
          length,
          targetX,
          targetZ,
          system,
          ready.csc.matrix,
          exactInterior,
        );
        if (hit !== null && hit.result.type === "certified" && hit.result.reserve === 0) {
          projectionSlot.active = hit.nextState;
          return hit.result;
        }
      }
    }
    // Certify negative reserve directly only when outside max(near, 1e-5 * scale) (dimensionless
    // Clarabel separation margin) and induced positional error is <= 1e-4 of `dist` (0.01% relative).
    const clearOutside: number = Math.max(near, 1e-5 * scale);
    if (dist > clearOutside && posErr <= 1e-4 * dist && dist - posErr > near) {
      projectionSlot.active = extractActiveProjection(
        ready.csc.matrix,
        raw,
        system.lower,
        system.upper,
        false,
      );
      return { type: "certified", reserve: -dist };
    }
    projectionSlot.active = null;
    return { type: "fallback" };
  }

  function search(
    question: Pick<IBearingQuestion, "contacts" | "force" | "twist">,
    about: Vector,
    length: number,
    farthest: number,
    witnesses: boolean = true,
  ): (x: number, z: number) => IBoundedReach {
    const system: IBoundedSystem | null = buildBoundedSystem(
      question,
      about,
      length,
      farthest,
    );
    if (system === null)
      return (): IBoundedReach => ({
        type: "stalled",
        place: { x: 0, z: 0, bearers: [] },
      });
    const ready: IReadyMassSlot = syncSlot(directionalSlot, system, 0);
    const { units, lower, upper, corners, size } = system;
    const count: number = system.columns;
    const linear: number[] = ready.linear;
    linear.fill(0);
    const { contacts } = question;
    return (x: number, z: number): IBoundedReach => {
      linear[0] = -x;
      linear[1] = -z;
      const result: Quadratic.IResult = ready.prepared.solve({
        hessian: ready.hessian,
        linear,
        constraints: ready.csc.matrix,
        lower,
        upper,
      });
      if (!result.success) {
        const type: IMassSolution["type"] = result.errors.some(
          ({ quadraticStatus }) => quadraticStatus === "infeasible",
        )
          ? "none"
          : "stalled";
        return { type, place: { x: 0, z: 0, bearers: [] } };
      }
      const raw: readonly number[] = result.value.x;
      const xPos: number = raw[0]! * units[0]!;
      const zPos: number = raw[1]! * units[1]!;
      if (!witnesses)
        return { type: "solved", place: { x: xPos, z: zPos, bearers: [] } };
      const values: Float64Array = new Float64Array(count);
      for (let unknown: number = 0; unknown < count; ++unknown)
        values[unknown] = raw[unknown]! * units[unknown]!;
      const bearers: readonly number[] = contacts.flatMap((_, contact) =>
        corners.some((one) => {
          if (one.contact !== contact) return false;
          const mag: number =
            one.normal !== null
              ? Math.abs(values[one.first]!) * V.length(one.normal)
              : V.length({
                  x: values[one.first]!,
                  y: values[one.first + 1]!,
                  z: values[one.first + 2]!,
                });
          return mag > LOADED * size;
        })
          ? [contact]
          : [],
      );
      return { type: "solved", place: { x: xPos, z: zPos, bearers } };
    };
  }

  return Object.assign(testFeasible, { project, search });
}

/** Extreme target-coordinate ratio above which projection falls back to exact outlining. */
const MAX_TARGET: number = 1e8;

/** Share of the whole force below which a contact counts as unloaded, as the program rounds. */
const LOADED: number = 1e-6;

interface IPreparedMassSlot {
  csc: IMassCscPlan | null;
  hessian: Quadratic.IMatrix | null;
  prepared: Quadratic.IPrepared | null;
  linear: number[];
  active: IActiveProjectionState | null;
  prevFeasible: Float64Array | null;
}

interface IReadyMassSlot {
  readonly csc: IMassCscPlan;
  readonly hessian: Quadratic.IMatrix;
  readonly prepared: Quadratic.IPrepared;
  readonly linear: number[];
}

function createSlot(): IPreparedMassSlot {
  return {
    csc: null,
    hessian: null,
    prepared: null,
    linear: [],
    active: null,
    prevFeasible: null,
  };
}

function buildDiagonalHessian(
  count: number,
  diag01: number,
): Quadratic.IMatrix {
  const start: number[] = new Array<number>(count + 1);
  const index: number[] = new Array<number>(count);
  const value: number[] = new Array<number>(count);
  for (let col: number = 0; col < count; ++col) {
    start[col] = col;
    index[col] = col;
    value[col] = col < 2 ? diag01 : 0;
  }
  start[count] = count;
  return { rows: count, columns: count, start, index, value };
}

function syncSlot(
  slot: IPreparedMassSlot,
  system: IBoundedSystem,
  diag01: number,
): IReadyMassSlot {
  if (
    slot.csc !== null &&
    slot.hessian !== null &&
    slot.prepared !== null &&
    slot.csc.matches(
      system.rows,
      system.columns,
      system.entryRows,
      system.entryCols,
      system.entryCount,
    )
  ) {
    slot.csc.fill(system.entryVals, system.entryCount);
    return {
      csc: slot.csc,
      hessian: slot.hessian,
      prepared: slot.prepared,
      linear: slot.linear,
    };
  }
  const csc: IMassCscPlan = prepareMassCsc(
    system.rows,
    system.columns,
    system.entryRows,
    system.entryCols,
    system.entryVals,
    system.entryCount,
  );
  const hessian: Quadratic.IMatrix = buildDiagonalHessian(
    system.columns,
    diag01,
  );
  const prepared: Quadratic.IPrepared = Quadratic.prepare({
    hessian,
    constraints: csc.matrix,
  });
  const linear: number[] = new Array<number>(system.columns).fill(0);
  slot.csc = csc;
  slot.hessian = hessian;
  slot.prepared = prepared;
  slot.linear = linear;
  slot.active = null;
  slot.prevFeasible = null;
  return { csc, hessian, prepared, linear };
}

function verifyPrimalFeasible(
  matrix: Quadratic.IMatrix,
  x: readonly number[],
  lower: readonly number[],
  upper: readonly number[],
): number | null {
  const ax: Float64Array = new Float64Array(matrix.rows);
  const rowMax: Float64Array = new Float64Array(matrix.rows);
  const { start, index, value } = matrix;
  for (let col: number = 0; col < matrix.columns; ++col) {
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
  const rowNormSq: Float64Array = new Float64Array(matrix.rows);
  for (let col: number = 0; col < matrix.columns; ++col) {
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
  for (let row: number = 0; row < matrix.rows; ++row) {
    const v: number = ax[row]!;
    const lo: number = lower[row]!;
    const hi: number = upper[row]!;
    const mVal: number = rowMax[row]!;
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
    const rowNorm: number = mVal * Math.sqrt(rowNormSq[row]!);
    const geomScale: number = Math.max(rowNorm, boundScale);
    // Dimensionless Clarabel primal feasibility verification margin (1e-7 of scaled row/bound norm).
    const tol: number = 1e-7 * geomScale;
    if (!(v >= lo - tol && v <= hi + tol)) return null;
    const viol: number =
      v < lo ? lo - v : v > hi ? v - hi : 0;
    if (viol > 0) rowViolSum += viol / rowNorm;
  }
  return rowViolSum >= 0 && rowViolSum < Infinity ? rowViolSum : null;
}

/**
 * Measure induced horizontal line-of-action displacement error in metres using the exact
 * minimum singular value `|force.y|` of the horizontal-plane moment operator, combining
 * direct 6D wrench residuals with lever-amplified constraint violations.
 */
function measureColdPosErr(
  { contacts, force, twist }: IBearingQuestion,
  about: Vector,
  length: number,
  system: IBoundedSystem,
  x: readonly number[],
  px: number,
  pz: number,
  rowViolSum: number,
): number | null {
  const size: number = V.length(force);
  const fyAbs: number = Math.abs(force.y);
  if (!(size > 0) || !(fyAbs > 0)) return null;
  const along: Vector = V.scale(force, 1 / size);
  let fx: number = 0;
  let fy: number = 0;
  let fz: number = 0;
  let mx: number = force.y * pz;
  let my: number = force.z * px - force.x * pz;
  let mz: number = -force.y * px;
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
  return posErr >= 0 && posErr < Infinity ? posErr : null;
}

/** Extract unscaled 3D corner force triples from a solved feasibility system. */
function extractCornerForces(
  system: IBoundedSystem,
  x: readonly number[],
): Float64Array {
  const count: number = system.corners.length;
  const out: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const meta = system.corners[i]!;
    if (meta.normal !== null) {
      const fn: number = x[meta.first]! * system.units[meta.first]!;
      out[3 * i] = fn * meta.normal.x;
      out[3 * i + 1] = fn * meta.normal.y;
      out[3 * i + 2] = fn * meta.normal.z;
    } else {
      out[3 * i] = x[meta.first]! * system.units[meta.first]!;
      out[3 * i + 1] = x[meta.first + 1]! * system.units[meta.first + 1]!;
      out[3 * i + 2] = x[meta.first + 2]! * system.units[meta.first + 2]!;
    }
  }
  return out;
}

/**
 * Attempt a chronological 0-LP minimum-norm 6x6 Gram projection of the previous feasible
 * 3D corner forces onto the new 6D wrench equilibrium, certifying exact unscaled 3D force,
 * moment, and per-corner round friction-cone laws with zero slack before skipping Clarabel.
 */
function tryWarmFeasible(
  question: IBearingQuestion,
  about: Vector,
  length: number,
  prevF: Float64Array,
): Float64Array | null {
  const { contacts, force, twist } = question;
  const size: number = V.length(force);
  const fyAbs: number = Math.abs(force.y);
  if (!(size > 0) || !(fyAbs > 0) || !(length > 0)) return null;

  let totalCorners: number = 0;
  for (let c: number = 0; c < contacts.length; ++c) {
    const contact = contacts[c]!;
    if (isLimitedContact(contact)) return null;
    totalCorners += contact.corners.length;
  }
  if (totalCorners === 0 || prevF.length !== 3 * totalCorners) return null;

  const along: Vector = V.scale(force, 1 / size);
  const targetM: Vector = V.scale(along, twist);
  const invLen: number = 1 / length;

  // Stage 1: Project only strictly-loaded corners while keeping unloaded zero-eligible corners
  // at exact 0 so minimum-norm updates never push unloaded corners below 0.
  const loadedMask: Uint8Array = new Uint8Array(totalCorners);
  let loadedCount: number = 0;
  const zeroThreshSq: number = (1e-6 * size) * (1e-6 * size);
  {
    let ci: number = 0;
    for (let c: number = 0; c < contacts.length; ++c) {
      const contact = contacts[c]!;
      const allowsZero: boolean = (contact.pull ?? 0) === 0;
      for (let k: number = 0; k < contact.corners.length; ++k) {
        const fx: number = prevF[3 * ci]!;
        const fy: number = prevF[3 * ci + 1]!;
        const fz: number = prevF[3 * ci + 2]!;
        if (!allowsZero || fx * fx + fy * fy + fz * fz > zeroThreshSq) {
          loadedMask[ci] = 1;
          ++loadedCount;
        }
        ++ci;
      }
    }
  }
  if (loadedCount > 0 && loadedCount < totalCorners) {
    const loadedHit: Float64Array | null = projectWarmFeasible(
      question,
      about,
      length,
      invLen,
      size,
      fyAbs,
      targetM,
      prevF,
      totalCorners,
      loadedMask,
    );
    if (loadedHit !== null) return loadedHit;
  }
  return projectWarmFeasible(
    question,
    about,
    length,
    invLen,
    size,
    fyAbs,
    targetM,
    prevF,
    totalCorners,
    null,
  );
}

function projectWarmFeasible(
  question: IBearingQuestion,
  about: Vector,
  length: number,
  invLen: number,
  size: number,
  fyAbs: number,
  targetM: Vector,
  prevF: Float64Array,
  totalCorners: number,
  activeMask: Uint8Array | null,
): Float64Array | null {
  const { contacts, force, near } = question;
  // Build 6x6 Gram matrix `G = E E^T` and residual `r = w_target - E prevF`
  // over active corners where `E` maps 3D corner forces to `[F; M / length]`.
  let r0: number = force.x;
  let r1: number = force.y;
  let r2: number = force.z;
  let r3: number = targetM.x * invLen;
  let r4: number = targetM.y * invLen;
  let r5: number = targetM.z * invLen;

  const gram: number[][] = Array.from({ length: 6 }, () =>
    new Array<number>(6).fill(0),
  );
  const armX: Float64Array = new Float64Array(totalCorners);
  const armY: Float64Array = new Float64Array(totalCorners);
  const armZ: Float64Array = new Float64Array(totalCorners);

  let idx: number = 0;
  for (let c: number = 0; c < contacts.length; ++c) {
    const contact = contacts[c]!;
    for (let k: number = 0; k < contact.corners.length; ++k) {
      if (activeMask !== null && activeMask[idx] === 0) {
        ++idx;
        continue;
      }
      const corner: Vector = contact.corners[k]!;
      const ax: number = (corner.x - about.x) * invLen;
      const ay: number = (corner.y - about.y) * invLen;
      const az: number = (corner.z - about.z) * invLen;
      armX[idx] = ax;
      armY[idx] = ay;
      armZ[idx] = az;

      const fx: number = prevF[3 * idx]!;
      const fy: number = prevF[3 * idx + 1]!;
      const fz: number = prevF[3 * idx + 2]!;
      r0 -= fx;
      r1 -= fy;
      r2 -= fz;
      r3 -= ay * fz - az * fy;
      r4 -= az * fx - ax * fz;
      r5 -= ax * fy - ay * fx;

      // Contribution of corner `idx` (`[I_3; [a]_x]`) to `G = E E^T`:
      gram[0]![0] = gram[0]![0]! + 1;
      gram[1]![1] = gram[1]![1]! + 1;
      gram[2]![2] = gram[2]![2]! + 1;
      gram[0]![4] = gram[0]![4]! + az;
      gram[0]![5] = gram[0]![5]! - ay;
      gram[1]![3] = gram[1]![3]! - az;
      gram[1]![5] = gram[1]![5]! + ax;
      gram[2]![3] = gram[2]![3]! + ay;
      gram[2]![4] = gram[2]![4]! - ax;
      const aSq: number = ax * ax + ay * ay + az * az;
      gram[3]![3] = gram[3]![3]! + (aSq - ax * ax);
      gram[3]![4] = gram[3]![4]! - ax * ay;
      gram[3]![5] = gram[3]![5]! - ax * az;
      gram[4]![4] = gram[4]![4]! + (aSq - ay * ay);
      gram[4]![5] = gram[4]![5]! - ay * az;
      gram[5]![5] = gram[5]![5]! + (aSq - az * az);
      ++idx;
    }
  }
  for (let i: number = 0; i < 6; ++i)
    for (let j: number = i + 1; j < 6; ++j) gram[j]![i] = gram[i]![j]!;

  const lambda: number[] | null = Dense.solveDenseSystem(gram, [
    r0,
    r1,
    r2,
    r3,
    r4,
    r5,
  ]);
  if (lambda === null) return null;
  const l0: number = lambda[0]!;
  const l1: number = lambda[1]!;
  const l2: number = lambda[2]!;
  const l3: number = lambda[3]!;
  const l4: number = lambda[4]!;
  const l5: number = lambda[5]!;

  const nextF: Float64Array = new Float64Array(3 * totalCorners);
  let sumFx: number = 0;
  let sumFy: number = 0;
  let sumFz: number = 0;
  let sumMx: number = 0;
  let sumMy: number = 0;
  let sumMz: number = 0;

  idx = 0;
  for (let c: number = 0; c < contacts.length; ++c) {
    const contact = contacts[c]!;
    const { normal, friction, pull } = contact;
    const held: number = pull ?? 0;
    for (let k: number = 0; k < contact.corners.length; ++k) {
      if (activeMask !== null && activeMask[idx] === 0) {
        ++idx;
        continue;
      }
      const ax: number = armX[idx]!;
      const ay: number = armY[idx]!;
      const az: number = armZ[idx]!;
      // `E^T lambda = l_{0..2} + l_{3..5} x a`
      const fx: number = prevF[3 * idx]! + l0 + (l4 * az - l5 * ay);
      const fy: number = prevF[3 * idx + 1]! + l1 + (l5 * ax - l3 * az);
      const fz: number = prevF[3 * idx + 2]! + l2 + (l3 * ay - l4 * ax);
      if (
        !(Math.abs(fx) < Infinity) ||
        !(Math.abs(fy) < Infinity) ||
        !(Math.abs(fz) < Infinity)
      )
        return null;
      if (normal !== null) {
        const fn: number = fx * normal.x + fy * normal.y + fz * normal.z;
        if (pull !== Infinity) {
          const capN: number = fn + held;
          if (!(capN >= 0)) return null;
          if (friction !== null && friction < Infinity) {
            const tx: number = fx - fn * normal.x;
            const ty: number = fy - fn * normal.y;
            const tz: number = fz - fn * normal.z;
            const ft: number = Math.sqrt(tx * tx + ty * ty + tz * tz);
            // Enforce inscribed 16-gon pyramid incircle so warm feasibility never accepts a point
            // outside the polygon tested by cold Clarabel (guarantees order-independence).
            if (
              friction === 0
                ? ft !== 0
                : !(ft <= friction * PYRAMID_INRADIUS * capN)
            )
              return null;
          }
        }
      }
      nextF[3 * idx] = fx;
      nextF[3 * idx + 1] = fy;
      nextF[3 * idx + 2] = fz;
      sumFx += fx;
      sumFy += fy;
      sumFz += fz;
      const corner: Vector = contact.corners[k]!;
      const rx: number = corner.x - about.x;
      const ry: number = corner.y - about.y;
      const rz: number = corner.z - about.z;
      sumMx += ry * fz - rz * fy;
      sumMy += rz * fx - rx * fz;
      sumMz += rx * fy - ry * fx;
      ++idx;
    }
  }

  const forceErr: number = V.distance({ x: sumFx, y: sumFy, z: sumFz }, force);
  const momentErr: number = V.distance(
    { x: sumMx, y: sumMy, z: sumMz },
    targetM,
  );
  // Dimensionless binary64 equilibrium verification ceiling (`1e-11`) paired with exact `near` positional bound.
  if (
    !(forceErr <= 1e-11 * size) ||
    !(momentErr <= 1e-11 * size * Math.max(1, length))
  )
    return null;
  const posErr: number = (momentErr + forceErr * length) / fyAbs;
  return posErr >= 0 && posErr <= near ? nextF : null;
}

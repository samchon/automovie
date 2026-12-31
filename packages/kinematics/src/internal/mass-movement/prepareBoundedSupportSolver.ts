import {
  AutoMovieGeometryMath,
  AutoMovieGeometryDenseLinearAlgebraOperations,
  AutoMovieGeometrySparseQuadratic,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { FRICTION_EDGES } from "./FRICTION_EDGES";
import type { IActiveProjectionState } from "./IActiveProjectionState";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedProjection } from "./IBoundedProjection";
import type { IBoundedReach } from "./IBoundedReach";
import type { IBoundedSupportSolver } from "./IBoundedSupportSolver";
import type { IBoundedValues } from "./IBoundedValues";
import type { ILevelPoint } from "./ILevelPoint";
import type { IMassSolution } from "./IMassSolution";
import { certifyTwoPointSupport } from "./certifyTwoPointSupport";
import { excludesRoundSupport } from "./excludesRoundSupport";
import { extractActiveProjection } from "./extractActiveProjection";
import { isLimitedContact } from "./isLimitedContact";
import { measureSupportError } from "./measureSupportError";
import { measureSupportRowSizes } from "./measureSupportRowSizes";
import { measureSupportRows } from "./measureSupportRows";
import { prepareBoundedProgram } from "./prepareBoundedProgram";
import type { preparePyramidSeparation } from "./preparePyramidSeparation";
import { sameSupportContacts } from "./sameSupportContacts";
import { solveActiveProjection } from "./solveActiveProjection";
import { supportExtent } from "./supportExtent";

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
  let feasibility: ReturnType<typeof prepareBoundedProgram> | undefined;
  let projection: ReturnType<typeof prepareBoundedProgram> | undefined;
  let directional: ReturnType<typeof prepareBoundedProgram> | undefined;
  let prevFeasible: Float64Array | null = null;
  let previous: {
    readonly question: IBearingQuestion;
    readonly line: ILevelPoint;
    readonly feasible: boolean;
  } | undefined;
  let active: IActiveProjectionState | null = null;
  let activePattern: AutoMovieGeometrySparseQuadratic.IPrepared | null = null;

  function testFeasible(
    question: IBearingQuestion,
    line: ILevelPoint,
    separate?: ReturnType<typeof preparePyramidSeparation>,
  ): boolean {
    // Repeating the very same question needs neither a projection of
    // the preceding witness nor another search for a separating plane.
    // A negative answer concerns only the inscribed pyramid.
    if (previous) {
      const prior = previous.question;
      if (Object.is(line.x, previous.line.x) && Object.is(line.z, previous.line.z) &&
          Object.is(question.height, prior.height) && Object.is(question.twist, prior.twist) &&
          Object.is(question.force.x, prior.force.x) && Object.is(question.force.y, prior.force.y) &&
          Object.is(question.force.z, prior.force.z) && Object.is(question.near, prior.near) &&
          Object.is(question.tolerance, prior.tolerance) && sameSupportContacts(question.contacts, prior.contacts))
        return previous.feasible;
    }
    const feasible = solveFeasibility(question, line, separate);
    previous = { question, line, feasible };
    return feasible;
  }

  function solveFeasibility(
    question: IBearingQuestion,
    line: ILevelPoint,
    separate?: ReturnType<typeof preparePyramidSeparation>,
  ): boolean {
    const { contacts, height } = question;
    const allCorners: readonly IAutoMovieVector3[] = contacts.flatMap(
      (contact) => contact.corners,
    );
    if (allCorners.length === 0) return false;
    const about: IAutoMovieVector3 = { x: line.x, y: height, z: line.z };
    const length: number = supportExtent(allCorners, about);
    // Exact 0-LP closed-form witness for 2 distinct unrestricted point contacts.
    if (
      allCorners.length === 2 &&
      certifyTwoPointSupport(question, about, length)
    )
      return true;
    if (prevFeasible !== null) {
      const warm: Float64Array | null = trySixEquations(
        question,
        about,
        length,
        prevFeasible,
      );
      if (warm !== null) {
        prevFeasible = warm;
        return true;
      }
    }
    // The six equations alone often answer inside every cone, which needs no program. Unlike the
    // answer above this one has no history.
    const direct: Float64Array | null = trySixEquations(question, about, length, null);
    if (direct !== null) {
      prevFeasible = direct;
      return true;
    }
    feasibility ??= prepareBoundedProgram(0);
    const ready = feasibility(question, about, length, null);
    // A strict dual rules out only this pyramid. Clear the same chronological
    // seed as a failed cold solve and let the round cones decide the reserve.
    if (ready === null || separate?.(ready.matrix, ready.system.upper)) {
      prevFeasible = null;
      return false;
    }
    const { system } = ready;
    ready.linear.fill(0);
    const result: AutoMovieGeometrySparseQuadratic.IResult = ready.prepared.solve({
      hessian: ready.hessian,
      linear: ready.linear,
      constraints: ready.matrix,
      lower: system.lower,
      upper: system.upper,
    });
    if (!result.success) {
      prevFeasible = null;
      return false;
    }
    const rows = measureSupportRows(ready.matrix, result.value.x, system.lower, system.upper);
    const error = rows === null ? null : measureSupportError(
      question, about, length, system, result.value.x, 0, 0, rows,
    );
    if (error === null || error > (question.tolerance ?? question.near)) {
      prevFeasible = null;
      return false;
    }
    prevFeasible = extractCornerForces(system, result.value.x);
    return true;
  }

  function project(
    question: IBearingQuestion,
    line: ILevelPoint,
  ): IBoundedProjection {
    const { contacts, height, near } = question;
    const allCorners: readonly IAutoMovieVector3[] = contacts.flatMap(
      (contact) => contact.corners,
    );
    if (allCorners.length === 0) return { type: "fallback" };
    const about: IAutoMovieVector3 = { ...AutoMovieGeometryVector3.mean(allCorners), y: height };
    const length: number = supportExtent(allCorners, about);
    const targetX: number = (line.x - about.x) / length;
    const targetZ: number = (line.z - about.z) / length;
    if (Math.max(Math.abs(targetX), Math.abs(targetZ)) >= MAX_TARGET)
      return { type: "fallback" };
    // Solve unboxed (farthest = Infinity): the squared-distance objective is strictly convex
    // and coercive in `(x, z)`, so infeasibility certifies global emptiness over all of R^2
    // without artificial box cutoffs.
    projection ??= prepareBoundedProgram(1);
    const ready = projection(question, about, length, Infinity);
    if (ready === null) return { type: "fallback" };
    const { system } = ready;
    if (activePattern !== ready.prepared) active = null;
    activePattern = ready.prepared;
    if (active !== null) {
      const hit = solveActiveProjection(
        question,
        line,
        about,
        length,
        targetX,
        targetZ,
        system,
        ready.matrix,
        active,
      );
      if (hit !== null) {
        active = hit.nextState;
        return hit.result;
      }
    }
    ready.linear.fill(0);
    ready.linear[0] = -targetX;
    ready.linear[1] = -targetZ;
    const result: AutoMovieGeometrySparseQuadratic.IResult = ready.prepared.solve({
      hessian: ready.hessian,
      linear: ready.linear,
      constraints: ready.matrix,
      lower: system.lower,
      upper: system.upper,
    });
    if (!result.success) {
      active = null;
      const empty: boolean = result.errors.some(
        ({ quadraticStatus }) => quadraticStatus === "infeasible",
      );
      return empty && excludesRoundSupport(question, about, length)
        ? { type: "empty" }
        : { type: "fallback" };
    }
    const raw: readonly number[] = result.value.x;
    const px: number = raw[0]! * length;
    const pz: number = raw[1]! * length;
    // Restoring the length unit can overflow the projected coordinates.
    if (
      AutoMovieGeometryMath.overflowsBinary64(px) ||
      AutoMovieGeometryMath.overflowsBinary64(pz)
    ) {
      active = null;
      return { type: "fallback" };
    }
    const rowViolSum: number | null = measureSupportRows(
      ready.matrix,
      raw,
      system.lower,
      system.upper,
    );
    if (rowViolSum === null) {
      active = null;
      return { type: "fallback" };
    }
    const posErr: number | null = measureSupportError(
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
      active = null;
      return { type: "fallback" };
    }
    const dx: number = px - (line.x - about.x);
    const dz: number = pz - (line.z - about.z);
    const dist: number = AutoMovieGeometryMath.hypot(dx, dz);
    // The distance between opposite coordinates can overflow.
    if (dist === Infinity) {
      active = null;
      return { type: "fallback" };
    }
    // Strictly preserve `near` AND bound induced positional error `posErr` in metres:
    // never widen the zero band with target magnitude or large-coordinate moment slack.
    // If Clarabel stops slightly above `near` (within its ~1e-7 interior-point tolerance)
    // or with `posErr` exceeding `near - dist`, test exact feasibility at `(targetX, targetZ)`
    // via the 5-check interior equality projection (which also enforces `posErr <= near`).
    if (dist + posErr <= Math.min(near, question.tolerance ?? Infinity)) {
      active = extractActiveProjection(
        ready.matrix,
        raw,
        system.lower,
        system.upper,
        true,
      );
      return { type: "certified", reserve: 0 };
    }
    const scale: number = Math.max(
      length,
      AutoMovieGeometryVector3.horizontalDistance(line, about),
    );
    // Probe exact interior active-set feasibility whenever cold LP stops within declared `near`
    // or within 1e-7 * scale (dimensionless Clarabel interior-point stopping margin).
    if (dist <= Math.max(near, 1e-7 * scale)) {
      const exactInterior = extractActiveProjection(
        ready.matrix,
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
          ready.matrix,
          exactInterior,
        );
        if (
          hit !== null &&
          hit.result.type === "certified" &&
          hit.result.reserve === 0
        ) {
          active = hit.nextState;
          return hit.result;
        }
      }
    }
    // Certify negative reserve directly only when outside max(near, 1e-5 * scale) (dimensionless
    // Clarabel separation margin) and induced positional error is <= 1e-4 of `dist` (0.01% relative).
    const clearOutside: number = Math.max(near, 1e-5 * scale);
    if (dist > clearOutside && posErr <= Math.min(1e-4 * dist, question.tolerance ?? Infinity) &&
        dist - posErr > near) {
      active = extractActiveProjection(
        ready.matrix,
        raw,
        system.lower,
        system.upper,
        false,
      );
      // The primal residual alone only bounds the error of the wrench.
      // A metric query needs a lower bound on the nearest distance too.
      // Use the same dual enclosure as a warm projection, or outline.
      if (question.tolerance !== undefined) {
        const hit = active && solveActiveProjection(
          question, line, about, length, targetX, targetZ, system, ready.matrix, active,
        );
        active = hit?.nextState ?? null;
        return hit?.result ?? { type: "fallback" };
      }
      return { type: "certified", reserve: -dist };
    }
    active = null;
    return { type: "fallback" };
  }

  function search(
    question: Pick<IBearingQuestion, "contacts" | "force" | "twist" | "tolerance">,
    about: IAutoMovieVector3,
    length: number,
    farthest: number,
    witnesses: boolean = true,
  ): (x: number, z: number) => IBoundedReach {
    directional ??= prepareBoundedProgram(0);
    const ready = directional(question, about, length, farthest);
    if (ready === null)
      return (): IBoundedReach => ({
        type: "stalled",
        place: { x: 0, z: 0, bearers: [] },
      });
    const { system } = ready;
    const { units, lower, upper, corners, size } = system;
    const linear: number[] = ready.linear;
    linear.fill(0);
    // Each direction changes only the objective. Keep the row lengths
    // and product buffer with this search, including across other searches.
    const sizes = measureSupportRowSizes(ready.matrix);
    const ax = new Float64Array(ready.matrix.rows);
    return (x: number, z: number): IBoundedReach => {
      linear[0] = -x;
      linear[1] = -z;
      const result: AutoMovieGeometrySparseQuadratic.IResult = ready.prepared.solve({
        hessian: ready.hessian,
        linear,
        constraints: ready.matrix,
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
      const violation = measureSupportRows(ready.matrix, raw, lower, upper, sizes, ax);
      const error = violation === null ? null : measureSupportError(
        question, about, length, system, raw, xPos, zPos, violation,
      );
      if (error === null || error > (question.tolerance ?? Infinity))
        return { type: "stalled", place: { x: 0, z: 0, bearers: [] } };
      if (!witnesses)
        return { type: "solved", error, place: { x: xPos, z: zPos, bearers: [] } };
      // Columns are grouped by contact. Stop reading its forces at the first witness.
      const bearers: number[] = [];
      const value = (column: number): number => raw[column]! * units[column]!;
      for (const { contact, first, normal } of corners) {
        if (bearers.at(-1) === contact) continue;
        const magnitude: number = normal !== null
          ? Math.abs(value(first)) * AutoMovieGeometryVector3.length(normal)
          : AutoMovieGeometryVector3.length({ x: value(first), y: value(first + 1), z: value(first + 2) });
        if (magnitude > LOADED * size) bearers.push(contact);
      }
      return { type: "solved", error, place: { x: xPos, z: zPos, bearers } };
    };
  }

  return Object.assign(testFeasible, { project, search });
}

/** Extreme target-coordinate ratio above which projection falls back to exact outlining. */
const MAX_TARGET: number = 1e8;

/** Share of the whole force below which a contact counts as unloaded, as the program rounds. */
const LOADED: number = 1e-6;

/** Extract unscaled 3D corner force triples from a solved feasibility system. */
function extractCornerForces(
  system: IBoundedValues,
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
 * Attempt a 0-LP minimum-norm 6x6 Gram projection of corner forces onto the 6D wrench
 * equilibrium, certifying exact unscaled 3D force, moment, and per-corner round friction-cone
 * laws with zero slack before skipping Clarabel. It starts from the previous feasible forces,
 * or without them from none, which gives the least forces that the six equations alone admit.
 */
function trySixEquations(
  question: IBearingQuestion,
  about: IAutoMovieVector3,
  length: number,
  previousForces: Float64Array | null,
): Float64Array | null {
  const { contacts, force, twist } = question;
  const size: number = AutoMovieGeometryVector3.length(force);
  const fyAbs: number = Math.abs(force.y);
  if (size <= 0 || fyAbs === 0 || length <= 0) return null;

  let totalCorners: number = 0;
  for (let c: number = 0; c < contacts.length; ++c) {
    const contact = contacts[c]!;
    if (isLimitedContact(contact)) return null;
    totalCorners += contact.corners.length;
  }
  const prevF: Float64Array = previousForces ?? new Float64Array(3 * totalCorners);
  if (totalCorners === 0 || prevF.length !== 3 * totalCorners) return null;

  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(force, 1 / size);
  const targetM: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(along, twist);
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
  if (previousForces !== null && loadedCount > 0 && loadedCount < totalCorners) {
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
  about: IAutoMovieVector3,
  length: number,
  invLen: number,
  size: number,
  fyAbs: number,
  targetM: IAutoMovieVector3,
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
      const corner: IAutoMovieVector3 = contact.corners[k]!;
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

  const lambda: number[] | null = AutoMovieGeometryDenseLinearAlgebraOperations.solveDenseSystem(gram, [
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
      // Reconstructing the corner force can overflow.
      if (
        AutoMovieGeometryMath.overflowsBinary64(fx) ||
        AutoMovieGeometryMath.overflowsBinary64(fy) ||
        AutoMovieGeometryMath.overflowsBinary64(fz)
      )
        return null;
      if (normal !== null) {
        const fn: number = fx * normal.x + fy * normal.y + fz * normal.z;
        if (pull !== Infinity) {
          const capN: number = fn + held;
          if (capN < 0) return null;
          if (friction !== null && friction < Infinity) {
            const tx: number = fx - fn * normal.x;
            const ty: number = fy - fn * normal.y;
            const tz: number = fz - fn * normal.z;
            const ft: number = Math.sqrt(tx * tx + ty * ty + tz * tz);
            // Enforce inscribed 16-gon pyramid incircle so warm feasibility never accepts a point
            // outside the polygon tested by cold Clarabel (guarantees order-independence).
            const inside = friction === 0
              ? ft === 0
              : ft <= friction * PYRAMID_INRADIUS * capN;
            if (!inside) return null;
          }
        }
      }
      nextF[3 * idx] = fx;
      nextF[3 * idx + 1] = fy;
      nextF[3 * idx + 2] = fz;
      sumFx += fx;
      sumFy += fy;
      sumFz += fz;
      const corner: IAutoMovieVector3 = contact.corners[k]!;
      const rx: number = corner.x - about.x;
      const ry: number = corner.y - about.y;
      const rz: number = corner.z - about.z;
      sumMx += ry * fz - rz * fy;
      sumMy += rz * fx - rx * fz;
      sumMz += rx * fy - ry * fx;
      ++idx;
    }
  }

  const forceErr: number = AutoMovieGeometryVector3.distance({ x: sumFx, y: sumFy, z: sumFz }, force);
  const momentErr: number = AutoMovieGeometryVector3.distance(
    { x: sumMx, y: sumMy, z: sumMz },
    targetM,
  );
  // Dimensionless binary64 equilibrium verification ceiling (`1e-11`) paired with exact `near` positional bound.
  const balanced = forceErr <= 1e-11 * size &&
    momentErr <= 1e-11 * size * Math.max(1, length);
  const posErr: number = (momentErr + forceErr * length) / fyAbs;
  return balanced && posErr >= 0 && posErr <= Math.min(near, question.tolerance ?? Infinity) ? nextF : null;
}

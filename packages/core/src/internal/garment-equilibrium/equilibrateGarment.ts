import type {
  IAutoMovieGarmentTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCoreGarmentEquilibrium as Equilibrium } from "../../garment/AutoMovieCoreGarmentEquilibrium";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IGarmentPlane } from "./IGarmentPlane";
import { inspectGarmentStep } from "./inspectGarmentStep";
import { prepareGarmentProjection } from "./prepareGarmentProjection";
import { prepareGarmentSweep } from "./prepareGarmentSweep";

/**
 * Minimize gravity plus the cut's elastic energy with prescribed pins
 * and linearized support. Each spring's Hessian is bounded above by
 * k I in relative coordinates, even in compression. Since |u-v|² is at
 * most 2(|u|²+|v|²), twice the incident stiffness is a diagonal majorant.
 * Use accelerated projected descent with the gradient restart of
 * O'Donoghue and Candès (2012), https://arxiv.org/abs/1204.3982.
 * This is a local solve. Admit only an observed force balance.
 */
export function equilibrateGarment(
  topology: IAutoMovieGarmentTopology,
  length: number,
  center: IAutoMovieVector3,
  clearance: number,
  settings: Equilibrium.IEnergy,
  p: Float64Array,
  columns: number,
  planes: readonly IGarmentPlane[],
  guard: number,
  loads?: Float64Array,
  prediction?: Equilibrium.IPrediction,
  envelope?: {
    project?: (next: Float64Array, verify?: Float64Array) => boolean | null;
    inspect: (next: Float64Array) => number | null;
    gap: (next: Float64Array) => number | null;
  },
): Equilibrium.Result<Equilibrium.IOutcome> {
  function failure(path: string, value: unknown, expected: string) {
    return refuseGeometry("measurement", "The sheet needs " + expected + ".", {
      path,
      value,
      expected,
    }).errors[0]!;
  }
  const { masses } = topology;
  const { steps, iterations, speed } = settings;
  const gravity: number = 9.80665;
  const period: number = Math.sqrt(length / gravity);
  const free: number = columns * 3;
  const { potential, springs, inertia, friction } = settings;
  function inertialForce(i: number): number {
    return inertia
      ? inertia.stiffness[Math.floor(i / 3)]! * (trial[i]! - inertia.predicted[i]!)
      : 0;
  }
  function external(i: number): number {
    return inertialForce(i) + (friction?.gradient[i] ?? 0);
  }
  // A free dart can fold behind the waist tangent on either support.
  // Certify local winding and self-contact before publishing any path.
  const indices = settings.sweep;
  if (
    (!indices &&
    !envelope) ||
    (indices &&
    !(settings.thickness &&
    settings.thickness > 0))
  )
    return refuseGeometry("measurement", "Supply a swept sheet with thickness or a placement constraint.",
      { path: "sweep" });
  const sweep = indices && prepareGarmentSweep(indices, p, settings.thickness!);
  // Backtracking changes the metric only for the current contact solve.
  const inverse: Float64Array = settings.inverse.slice();
  const forces: Float64Array = new Float64Array(p.length);
  const origin: Float64Array | undefined = planes[0]?.weights
    ? p.slice()
    : undefined;
  const region: number[] = origin
    ? [...new Set(planes.flatMap((plane) => plane.corners))]
    : [];
  const trial: Float64Array = prediction?.trial ?? p.slice();
  const next: Float64Array = p.slice();
  const project = planes[0]?.weights
    ? prepareGarmentProjection(
        masses.length,
        columns,
        planes,
        clearance + guard,
        guard,
        inverse,
        clearance / iterations,
      )
    : envelope?.project;
  const before: Float64Array | undefined = project &&
    new Float64Array(p.length);
  let t: number = prediction?.order ?? 1;
  let drift: number = Infinity;
  // Recheck a carried pose before introducing any numerical drift. A
  // common translation with matching velocity preserves the old balance.
  let verify: boolean = inertia !== undefined && !prediction;
  let refine = verify;
  let accelerated: boolean = t > 1;
  // Restart at the last feasible pose before shortening the step. Each
  // attempt consumes one iteration of the caller's existing solve budget.
  function backtrack(): void {
    if (!accelerated)
      for (let i: number = columns; i < inverse.length; ++i) inverse[i]! *= 0.5;
    trial.set(p);
    t = 1;
    accelerated = false;
    verify = false;
  }
  descent: for (let n: number = 1; n <= steps * iterations; ++n) {
    let energy: number = 0;
    if (potential) {
      const response = potential.evaluate(trial, forces);
      if (!response.success) {
        if (!accelerated) return response;
        backtrack();
        continue;
      }
      energy = response.value.membrane + response.value.bending;
    } else forces.fill(0);
    for (let i: number = 0; i < masses.length; ++i)
      forces[3 * i + 1]! += gravity * masses[i]!;
    if (inertia)
      for (let i: number = 0; i < p.length; ++i) forces[i]! += external(i);
    for (const { a, b, rest, stiffness } of springs) {
      const x: number = trial[a]! - trial[b]!;
      const y: number = trial[a + 1]! - trial[b + 1]!;
      const z: number = trial[a + 2]! - trial[b + 2]!;
      const scale: number = stiffness *
        (1 -
        rest / Math.sqrt(x * x + y * y + z * z));
      forces[a]! += scale * x;
      forces[a + 1]! += scale * y;
      forces[a + 2]! += scale * z;
      forces[b]! -= scale * x;
      forces[b + 1]! -= scale * y;
      forces[b + 2]! -= scale * z;
    }
    for (let i: number = free; i < p.length; ++i)
      next[i] = trial[i]! - inverse[Math.floor(i / 3)]! * forces[i]!;
    let contactReaction: number = 0;
    before?.set(next);
    const constrain = (q: Float64Array): boolean | null => project
      ? project(q, verify ? p : undefined)
      : true;
    // A descent direction may be inexact. Reconcile every active load
    // before accepting either the position or the force certificate.
    const projected = settings.projectStretch?.(
      next,
      inverse,
      constrain,
      refine ? iterations : 1,
    );
    const tension = projected?.loads;
    if (before && tension)
      for (let i: number = free; i < p.length; ++i)
        before[i]! -= inverse[Math.floor(i / 3)]! * tension[i]!;
    const active = projected ? projected.active : constrain(next);
    if (active === null)
      return { success: false, value: null, errors: [failure("contact", n, "a feasible contact manifold")] };
    // As in Codim-IPC's shell line search, reject an invalid trial before
    // committing any motion. In particular a momentum overshoot need not
    // invalidate a physically feasible drape.
    const face: number | null = indices
      ? inspectGarmentStep(indices, p, next)
      : envelope!.inspect(next);
    if (face !== null) {
      // The extrapolation across a support change can enter a fold
      // that ordinary descent cannot leave. First restart momentum and
      // shorten the step as usual. Only abandon this path if even a
      // plain step within the coordinate guard reverses the same sheet.
      if (origin && prediction && !accelerated && !verify) {
        const { particles, indices } = topology;
        let movement: number = 0;
        for (let j: number = 3 * face; j < 3 * face + 3; ++j) {
          const i: number = 3 * particles[indices[j]!]!;
          movement = Math.max(movement, Math.hypot(next[i]! - p[i]!,
            next[i + 1]! - p[i + 1]!, next[i + 2]! - p[i + 2]!));
        }
        if (movement <= guard)
          return { success: true, value: { type: "restart", face, steps: Math.ceil(n / iterations) } };
      }
      backtrack();
      continue;
    }
    if (potential) {
      // The flat membrane diagonal is an initial estimate only. Test the
      // current quadratic upper model including bending (Newton Kamino
      // APGD check_descent). Linear gravity cancels on both sides.
      let bound: number = 0;
      for (let i: number = free; i < p.length; ++i) {
        const d: number = next[i]! - trial[i]!;
        const particle = Math.floor(i / 3);
        const g = forces[i]! - (i % 3 === 1 ? gravity * masses[particle]! : 0);
        // Remove the exact quadratic inertial increment from both sides
        // before comparing the material energy to its local majorant.
        bound += d * (g + 0.5 * d / inverse[particle]!);
        if (inertia)
          bound -= d * (external(i) +
          0.5 * d * inertia.stiffness[particle]!);
      }
      const candidate = potential.energy(next);
      if (
        !candidate.success ||
        candidate.value.membrane + candidate.value.bending > energy + bound
      ) {
        backtrack();
        continue;
      }
    }
    // The constitutive limit produces internal forces, distinct from
    // skin reactions. Include it only after the elastic majorant check.
    if (tension)
      for (let i: number = 0; i < p.length; ++i) forces[i]! += tension[i]!;
    if (verify) loads?.set(forces);
    let restart: number = 0;
    let peak: number = 0;
    for (let i: number = free; i < p.length; i += 3) {
      const weight: number = inverse[i / 3]!;
      let square: number = 0;
      for (let j: number = i; j < i + 3; ++j) {
        const delta: number = trial[j]! - next[j]!;
        // Static force balance, as in MuJoCo da8449a1 PrimalUpdateGrad
        // with zero acceleration. A stiff step can round away entirely
        // even under a finite load. Subtract only the contact correction.
        const contact: number = before ? (next[j]! - before[j]!) / weight : 0;
        if (verify && j === i + 1) contactReaction += contact;
        const residual: number = forces[j]! - contact;
        square += residual * residual;
        restart += delta * (next[j]! - p[j]!) / weight;
      }
      peak = Math.max(peak, square / masses[i / 3]! ** 2);
    }
    // The force residual must not accelerate any free mass beyond the
    // requested rest speed over the gravitational time of the garment.
    drift = Math.sqrt(peak) * period;
    // With no displacement in either the plain step or its prediction,
    // extrapolating again would repeat the same unresolved load.
    if (
      !accelerated &&
      drift > speed &&
      next.every((value, i) => value === p[i] && value === trial[i])
    )
      return { success: false, value: null, errors: [failure("steps", { steps: Math.ceil(n / iterations), drift },
        "a representable descent step under the residual load")] };
    if (!Number.isFinite(drift))
      return { success: false, value: null, errors: [failure("edge", n, "a resolved elastic response")] };
    if (drift <= speed && active) {
      if (settings.projectStretch && !refine) {
        refine = true;
        trial.set(p);
        t = 1;
        accelerated = false;
        continue;
      }
      if (verify) {
        let reaction: number = 0;
        let fx: number = 0;
        let fy: number = 0;
        let fz: number = 0;
        let tx: number = 0;
        let ty: number = 0;
        let tz: number = 0;
        let allowed: number = 0;
        let momentBound: number = 0;
        for (let i: number = 0; i < p.length; i += 3) {
          const mass: number = masses[i / 3]!;
          const weight: number = inverse[i / 3]!;
          const x: number = (i < free ? forces[i]! : before ? (next[i]! - before[i]!) / weight : 0) -
            external(i);
          const y: number = (i < free ? forces[i + 1]! :
            before ? (next[i + 1]! - before[i + 1]!) / weight : 0) - mass * gravity - external(i + 1);
          const z: number = (i < free ? forces[i + 2]! : before ? (next[i + 2]! - before[i + 2]!) / weight : 0) -
            external(i + 2);
          if (i < free) reaction += forces[i + 1]!;
          else {
            allowed += mass * speed / period;
            momentBound +=
              Math.hypot(p[i]!, p[i + 1]!, p[i + 2]!) * mass * speed / period;
          }
          fx += x;
          fy += y;
          fz += z;
          tx += p[i + 1]! * z - p[i + 2]! * y;
          ty += p[i + 2]! * x - p[i]! * z;
          tz += p[i]! * y - p[i + 1]! * x;
        }
        const balance: { force: number; moment: number; acceleration: number } = {
          force: Math.hypot(fx, fy, fz),
          moment: Math.hypot(tx, ty, tz),
          acceleration: Math.sqrt(peak),
        };
        if (!(balance.force <= allowed && balance.moment <= momentBound))
          return { success: false, value: null, errors: [failure("support", balance, "balanced force and moment")] };
        if (sweep?.(p, true, p)) {
          backtrack();
          continue;
        }
        return {
          success: true,
          value: {
            type: "rest",
            reaction,
            contactReaction,
            speed: drift,
            balance,
            steps: Math.ceil(n / iterations),
          },
        };
      }
      // Re-evaluate the actual delivered positions after world translation,
      // without extrapolation. Never report loads from a trial pose.
      for (let i: number = 0; i < p.length; i += 3) {
        next[i] = next[i]! + center.x - center.x;
        next[i + 1] = next[i + 1]! + center.y - center.y;
        next[i + 2] = next[i + 2]! + center.z - center.z;
      }
      if (indices && inspectGarmentStep(indices, p, next) !== null)
        return { success: false, value: null, errors: [failure("waist", center, "a resolved world placement")] };
      if (sweep?.(next, false, p)) {
        backtrack();
        continue;
      }
      p.set(next);
      trial.set(p);
      verify = true;
      t = 1;
      accelerated = false;
      continue;
    }
    const nextT: number = restart > 0 ? 1 : (1 + Math.sqrt(1 + 4 * t * t)) / 2;
    const momentum: number = restart > 0 ? 0 : (t - 1) / nextT;
    for (let j: number = free; j < p.length; ++j)
      trial[j] = next[j]! + momentum * (next[j]! - p[j]!);
    // A candidate identified within clearance plus one activation width
    // can change features after that much travel. Rebuild those constraints
    // before spending more iterations on a stale linearization. Every
    // proposed update still goes through continuous full-surface checks.
    if (origin && !verify)
      for (const vertex of region) {
        const i: number = vertex * 3;
        const x: number = next[i]! - origin[i]!;
        const y: number = next[i + 1]! - origin[i + 1]!;
        const z: number = next[i + 2]! - origin[i + 2]!;
        if (x * x + y * y + z * z < clearance ** 2) continue;
        if (sweep?.(next, true, p)) {
          backtrack();
          continue descent;
        }
        p.set(next);
        const positions: Float64Array = next;
        for (let j: number = 0; j < p.length; j += 3) {
          positions[j]! += center.x;
          positions[j + 1]! += center.y;
          positions[j + 2]! += center.z;
        }
        return {
          success: true,
          value: {
            type: "refresh",
            positions,
            prediction: { order: nextT, trial },
            steps: Math.ceil(n / iterations),
          },
        };
      }
    verify = false;
    // The barycentric projector already certifies every row, including
    // the inactive ones. The delivered pose is measured independently.
    const gap: number | null = origin ? null : (envelope?.gap(next) ?? null);
    if (gap !== null && !(gap >= clearance))
      return { success: false, value: null, errors: [failure("clearance", [n, gap], "skin separation")] };
    accelerated = momentum !== 0;
    if (sweep?.(next, false, p)) {
      backtrack();
      continue;
    }
    p.set(next);
    t = nextT;
  }
  return {
    success: false,
    value: null,
    errors: [
      failure(
        "steps",
        { steps, drift },
        "force balance within the requested step budget",
      ),
    ],
  };
}

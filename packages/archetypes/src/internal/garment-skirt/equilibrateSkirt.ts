import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEnergy } from "./ISkirtEnergy";
import type { ISkirtPlane } from "./ISkirtPlane";
import type { ISkirtPrediction } from "./ISkirtPrediction";
import type { ISkirtRefresh } from "./ISkirtRefresh";
import type { ISkirtRest } from "./ISkirtRest";
import type { ISkirtRestart } from "./ISkirtRestart";
import { inspectSkirt } from "./inspectSkirt";
import { inspectSkirtStep } from "./inspectSkirtStep";
import { prepareSkirtContact } from "./prepareSkirtContact";
import { prepareSkirtProjection } from "./prepareSkirtProjection";
import { prepareSkirtSweep } from "./prepareSkirtSweep";
import { skirtError } from "./skirtError";
import { skirtGap } from "./skirtGap";

/**
 * Minimize gravity plus the cut's elastic energy with prescribed waist
 * and frictionless support. Each spring's Hessian is bounded above by
 * k I in relative coordinates, even in compression. Since |u-v|² is at
 * most 2(|u|²+|v|²), twice the incident stiffness is a diagonal majorant.
 * Use accelerated projected descent with the gradient restart of
 * O'Donoghue and Candès (2012), https://arxiv.org/abs/1204.3982.
 * This is a local solve. Admit only an observed force balance.
 */
export function equilibrateSkirt(
  cut: Skirt.ICut,
  support: Skirt.ISupport,
  settings: ISkirtEnergy,
  p: Float64Array,
  columns: number,
  planes: readonly ISkirtPlane[],
  guard: number,
  loads?: Float64Array,
  prediction?: ISkirtPrediction,
): Skirt.Result<ISkirtRefresh | ISkirtRest | ISkirtRestart> {
  const { masses } = cut.topology;
  const { steps, iterations, speed } = settings;
  const gravity: number = 9.80665;
  const period: number = Math.sqrt(cut.drops.at(-1)! / gravity);
  const free: number = columns * 3;
  const { potential, springs } = settings;
  // A free dart can fold behind the waist tangent. On a hanger, certify
  // winding locally and check the entire material path before publishing.
  const indices = settings.sweep;
  const sweep = indices && prepareSkirtSweep(indices, p, settings.thickness!);
  // Backtracking changes the metric only for the current contact solve.
  const inverse: Float64Array = settings.inverse.slice();
  const forces: Float64Array = new Float64Array(p.length);
  const origin: Float64Array | undefined = planes[0]?.weights ? p.slice() : undefined;
  const region: number[] = origin ? [...new Set(planes.flatMap((plane) => plane.corners))] : [];
  const trial: Float64Array = prediction?.trial ?? p.slice();
  const next: Float64Array = p.slice();
  const project = planes[0]?.weights
    ? prepareSkirtProjection(masses.length, columns, planes, support.clearance + guard,
      guard, inverse, support.clearance / iterations)
    : prepareSkirtContact(masses.length, columns, planes, support.clearance, guard);
  const before: Float64Array | undefined = project && new Float64Array(p.length);
  let t: number = prediction?.order ?? 1;
  let drift: number = Infinity;
  let verify: boolean = false;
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
  for (let n: number = 1; n <= steps * iterations; ++n) {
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
    for (let i: number = 0; i < masses.length; ++i) forces[3*i+1]! += gravity * masses[i]!;
    for (const { a, b, rest, stiffness } of springs) {
      const x: number = trial[a]! - trial[b]!;
      const y: number = trial[a+1]! - trial[b+1]!;
      const z: number = trial[a+2]! - trial[b+2]!;
      const scale: number = stiffness * (1 - rest / Math.sqrt(x*x + y*y + z*z));
      forces[a]! += scale*x;
      forces[a+1]! += scale*y;
      forces[a+2]! += scale*z;
      forces[b]! -= scale*x;
      forces[b+1]! -= scale*y;
      forces[b+2]! -= scale*z;
    }
    for (let i: number = free; i < p.length; ++i)
      next[i] = trial[i]! - inverse[Math.floor(i/3)]! * forces[i]!;
    let contactReaction: number = 0;
    before?.set(next);
    if (verify) loads?.set(forces);
    const active: boolean | null = project ? project(next, verify ? p : undefined) : true;
    if (active === null)
      return { success: false, value: null, errors: [skirtError("contact", n, "a feasible contact manifold")] };
    // As in Codim-IPC's shell line search, reject an invalid trial before
    // committing any motion. In particular a momentum overshoot need not
    // invalidate a physically feasible drape.
    const face: number | null = indices ? inspectSkirtStep(indices, p, next) : inspectSkirt(cut.topology, next);
    if (face !== null) {
      // The extrapolation across a support change can enter a fold
      // that ordinary descent cannot leave. First restart momentum and
      // shorten the step as usual. Only abandon this path if even a
      // plain step within the coordinate guard reverses the same sheet.
      if (origin && prediction && !accelerated && !verify) {
        const { particles, indices } = cut.topology;
        let movement: number = 0;
        for (let j: number = 3 * face; j < 3 * face + 3; ++j) {
          const i: number = 3 * particles[indices[j]!]!;
          movement = Math.max(movement, Math.hypot(next[i]! - p[i]!,
            next[i+1]! - p[i+1]!, next[i+2]! - p[i+2]!));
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
        const g: number = forces[i]! - (i % 3 === 1 ? gravity * masses[Math.floor(i/3)]! : 0);
        bound += d * (g + 0.5 * d / inverse[Math.floor(i/3)]!);
      }
      const candidate = potential.energy(next);
      if (!candidate.success || candidate.value.membrane + candidate.value.bending > energy + bound) {
        backtrack();
        continue;
      }
    }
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
    if (!accelerated && drift > speed && next.every((value, i) => value === p[i] && value === trial[i]))
      return { success: false, value: null, errors: [skirtError("steps", { steps: Math.ceil(n / iterations), drift },
        "a representable descent step under the residual load")] };
    if (!Number.isFinite(drift))
      return { success: false, value: null, errors: [skirtError("edge", n, "a resolved elastic response")] };
    if (drift <= speed && active) {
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
          const x: number = i < free ? forces[i]! : before ? (next[i]! - before[i]!) / weight : 0;
          const y: number = (i < free ? forces[i+1]! :
            before ? (next[i+1]! - before[i+1]!) / weight : 0) - mass * gravity;
          const z: number = i < free ? forces[i+2]! : before ? (next[i+2]! - before[i+2]!) / weight : 0;
          if (i < free) reaction += forces[i+1]!;
          else {
            allowed += mass * speed / period;
            momentBound += Math.hypot(p[i]!, p[i+1]!, p[i+2]!) * mass * speed / period;
          }
          fx += x;
          fy += y;
          fz += z;
          tx += p[i+1]! * z - p[i+2]! * y;
          ty += p[i+2]! * x - p[i]! * z;
          tz += p[i]! * y - p[i+1]! * x;
        }
        const balance: Skirt.IBalance = {
          force: Math.hypot(fx, fy, fz), moment: Math.hypot(tx, ty, tz), acceleration: Math.sqrt(peak),
        };
        if (!(balance.force <= allowed && balance.moment <= momentBound))
          return { success: false, value: null, errors: [skirtError("support", balance, "balanced force and moment")] };
        if (sweep?.(p, true, p)) {
          backtrack();
          continue;
        }
        return { success: true, value: { type: "rest", reaction, contactReaction, speed: drift,
          balance, steps: Math.ceil(n / iterations) } };
      }
      // Re-evaluate the actual delivered positions after world translation,
      // without extrapolation. Never report loads from a trial pose.
      for (let i: number = 0; i < p.length; i += 3) {
        next[i] = next[i]! + support.waist.x - support.waist.x;
        next[i+1] = next[i+1]! + support.waist.y - support.waist.y;
        next[i+2] = next[i+2]! + support.waist.z - support.waist.z;
      }
      if (indices && inspectSkirtStep(indices, p, next) !== null)
        return { success: false, value: null, errors: [skirtError("waist", support.waist, "a resolved world placement")] };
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
    const nextT: number = restart > 0 ? 1 : (1 + Math.sqrt(1 + 4*t*t)) / 2;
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
        const y: number = next[i+1]! - origin[i+1]!;
        const z: number = next[i+2]! - origin[i+2]!;
        if (x*x + y*y + z*z < support.clearance ** 2) continue;
        p.set(next);
        const positions: Float64Array = next;
        for (let j: number = 0; j < p.length; j += 3) {
          positions[j]! += support.waist.x;
          positions[j+1]! += support.waist.y;
          positions[j+2]! += support.waist.z;
        }
        return { success: true, value: { type: "refresh", positions,
          prediction: { order: nextT, trial }, steps: Math.ceil(n / iterations) } };
      }
    verify = false;
    // The barycentric projector already certifies every row, including
    // the inactive ones. The delivered pose is measured independently.
    const gap: number | null = origin ? null : skirtGap(planes, next);
    if (gap !== null && !(gap >= support.clearance))
      return { success: false, value: null, errors: [skirtError("clearance", [n, gap], "skin separation")] };
    accelerated = momentum !== 0;
    if (sweep?.(next, false, p)) {
      backtrack();
      continue;
    }
    p.set(next);
    t = nextT;
  }
  return { success: false, value: null, errors: [skirtError("steps", { steps, drift },
    "force balance within the requested step budget")] };
}

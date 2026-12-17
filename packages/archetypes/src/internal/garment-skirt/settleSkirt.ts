import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtEnergy } from "./ISkirtEnergy";
import type { ISkirtPlane } from "./ISkirtPlane";
import type { ISkirtPrediction } from "./ISkirtPrediction";
import type { ISkirtRefresh } from "./ISkirtRefresh";
import type { ISkirtRestart } from "./ISkirtRestart";
import type { ISkirtSettled } from "./ISkirtSettled";
import { equilibrateSkirt } from "./equilibrateSkirt";
import { inspectSkirt } from "./inspectSkirt";
import { skirtError } from "./skirtError";
import { skirtGap } from "./skirtGap";

/**
 * Solve the compliant sheet directly at rest. For a rigid distance
 * constraint the elastic force cannot be inferred from extension.
 * In this case use Macklin, Müller and Chentanez, XPBD (2016), eq. 18.
 * https://matthias-research.github.io/pages/publications/XPBD.pdf
 * Macklin et al., Small Steps in Physics Simulation (2019), Algorithm 1.
 * Each substep starts with zero multipliers and makes one projection sweep.
 * Only the fixed band has zero inverse mass. The plane constraints
 * enclose a stationary obstacle, with free tangential sliding. The edge model
 * has no separately calibrated bending stiffness or friction.
 */
export function settleSkirt(
  cut: Skirt.ICut,
  support: Skirt.ISupport,
  settings: Skirt.ISettings | ISkirtEnergy,
  p: Float64Array,
  pins: Float64Array,
  edges: ISkirtEdge[],
  planes: readonly ISkirtPlane[],
  guard: number,
  loads?: Float64Array,
  prediction?: ISkirtPrediction,
): Skirt.Result<ISkirtSettled | ISkirtRefresh | ISkirtRestart> {
  const { topology } = cut;
  const { masses, seams, particles, rims } = topology;
  const { iterations, steps, speed } = settings;
  const { waist, clearance } = support;
  const columns: number = pins.length / 3;
  const last: Float64Array = new Float64Array(p.length);
  if ("inverse" in settings) {
    const rest = equilibrateSkirt(
      cut,
      support,
      settings,
      p,
      columns,
      planes,
      guard,
      loads,
      prediction,
    );
    if (!rest.success) return rest;
    if (rest.value.type !== "rest") return { success: true, value: rest.value };
    const { steps, speed, reaction, contactReaction, balance } = rest.value;
    return observe(steps, speed, reaction, contactReaction, balance);
  }
  const { compliance } = settings;
  const step: number = settings.step / iterations;
  const inverse: Float64Array = Float64Array.from(
    masses,
    (m: number, i: number): number => i < columns ? 0 : 1 / m,
  );
  const gravity: number = 9.80665;
  const dt2: number = step * step;
  const stretchAlpha: number = compliance / dt2;
  const bendAlpha: number = settings.bendCompliance / dt2;
  // Critical damping for the small-angle pendulum mode of a hanging strip.
  const attenuation: number = Math.exp(
    -2 * step * Math.sqrt(gravity / cut.drops.at(-1)!),
  );
  const velocity: Float64Array = new Float64Array(p.length);
  let held: number = 0;
  for (let j: number = 0; j < columns; ++j) held += masses[j]!;
  let peak: number = Infinity;
  let reaction: number = 0;
  let quiet: number = 0;
  let gap: number | null = null;
  const quietSteps: number = Math.ceil(
    Math.sqrt(cut.drops.at(-1)! / gravity) / step,
  );
  for (let n: number = 1; n <= steps * iterations; ++n) {
    last.set(p);
    for (let j: number = pins.length; j < p.length; ++j)
      p[j]! +=
        velocity[j]! * step * attenuation - (j % 3 === 1 ? gravity * dt2 : 0);
    reaction = held * gravity;
    let contactReaction: number = 0;
    {
      for (const edge of edges) {
        const { a, b, rest } = edge;
        const alpha: number = edge.bend ? bendAlpha : stretchAlpha;
        const wa: number = inverse[a]!;
        const wb: number = inverse[b]!;
        if (wa + wb === 0) continue;
        const i: number = 3 * a;
        const k: number = 3 * b;
        const x: number = p[i]! - p[k]!;
        const y: number = p[i + 1]! - p[k + 1]!;
        const z: number = p[i + 2]! - p[k + 2]!;
        const length: number = Math.sqrt(x * x + y * y + z * z);
        if (!(length > 0 && Number.isFinite(length)))
          return { success: false, value: null, errors: [skirtError("edge", [n, a, b], "a regular edge")] };
        const delta: number = (rest - length) / (wa + wb + alpha);
        const scale: number = delta / length;
        p[i]! += wa * scale * x;
        p[i + 1]! += wa * scale * y;
        p[i + 2]! += wa * scale * z;
        p[k]! -= wb * scale * x;
        p[k + 1]! -= wb * scale * y;
        p[k + 2]! -= wb * scale * z;
        if (!wa) reaction -= scale * y / dt2;
        if (!wb) reaction += scale * y / dt2;
      }
      for (const { x, y, z, offset, corners } of planes)
        for (const v of corners) {
          if (v < columns) continue;
          const i: number = 3 * v;
          const push: number = offset + clearance + guard -
            (x * p[i]! + y * p[i + 1]! + z * p[i + 2]!);
          if (push > 0) {
            contactReaction += masses[v]! * push * y / dt2;
            p[i]! += push * x;
            p[i + 1]! += push * y;
            p[i + 2]! += push * z;
          }
        }
    }
    peak = 0;
    for (let i: number = pins.length; i < p.length; i += 3) {
      let square: number = 0;
      for (let k: number = i; k < i + 3; ++k) {
        const rate: number = (p[k]! - last[k]!) / step;
        velocity[k] = rate;
        square += rate * rate;
      }
      peak = Math.max(peak, square);
      if (!(p[i + 1]! < 0))
        return { success: false, value: null, errors: [skirtError("height", [n, i / 3], "cloth below the band")] };
    }
    peak = Math.sqrt(peak);
    const inverted: number | null = inspectSkirt(topology, p);
    if (inverted !== null)
      return { success: false, value: null, errors: [skirtError("face", [n, inverted], "an outward face")] };
    gap = skirtGap(planes, p);
    if (gap !== null && !(gap >= clearance))
      return { success: false, value: null, errors: [skirtError("clearance", [n, gap], "skin separation")] };
    // Require a full gravitational time scale of continuously quiet steps.
    quiet = peak <= speed ? quiet + 1 : 0;
    if (quiet < quietSteps || n % iterations !== 0) continue;
    return observe(n / iterations, peak, reaction, contactReaction);
  }
  return {
    success: false,
    value: null,
    errors: [
      skirtError(
        "steps",
        [steps, peak],
        "convergence within the requested step budget",
      ),
    ],
  };

  function observe(
    completed: number,
    drift: number,
    reaction: number,
    contactReaction: number,
    balance?: Skirt.IBalance,
  ): Skirt.Result<ISkirtSettled> {
    for (let i: number = pins.length + 1; i < p.length; i += 3)
      if (!(p[i]! < 0))
        return { success: false, value: null, errors: [skirtError("height", i, "cloth below the band")] };
    // Re-read the actual world triples. A large translation can collapse
    // local detail even if every translated coordinate remains finite.
    for (let i: number = 0; i < p.length; i += 3) {
      last[i] = p[i]! + waist.x;
      last[i + 1] = p[i + 1]! + waist.y;
      last[i + 2] = p[i + 2]! + waist.z;
      p[i] = last[i]! - waist.x;
      p[i + 1] = last[i + 1]! - waist.y;
      p[i + 2] = last[i + 2]! - waist.z;
    }
    const gap: number | null = skirtGap(planes, p);
    const swept: boolean = "inverse" in settings && !!settings.sweep;
    if (
      (!swept &&
      inspectSkirt(topology, p) !== null) ||
      (gap !== null &&
      !(gap >=
      clearance))
    )
      return { success: false, value: null, errors: [skirtError("waist", waist, "a resolved world placement")] };
    let seamResidual: number = 0;
    for (const seam of seams)
      for (let j: number = 0; j < seam.a.length; ++j) {
        const a: number = 3 * particles[seam.a[j]!]!;
        const b: number = 3 * particles[seam.b[j]!]!;
        seamResidual = Math.max(seamResidual, Math.hypot(p[a]! - p[b]!, p[a + 1]! - p[b + 1]!,
          p[a + 2]! - p[b + 2]!));
      }
    let waistError: number = 0;
    for (let i: number = 0; i < pins.length; i += 3)
      waistError = Math.max(waistError, Math.hypot(p[i]! - pins[i]!, p[i + 1]! - pins[i + 1]!,
        p[i + 2]! - pins[i + 2]!));
    const mass: number = masses.reduce((a, b) => a + b, 0);
    let hemHeight: number = Infinity;
    for (const v of rims[1]!.particles)
      hemHeight =
      Math.min(hemHeight, last[3 * v + 1]!);
    if (
      !last.every(Number.isFinite) ||
      !Number.isFinite(reaction) ||
      !Number.isFinite(contactReaction)
    )
      return { success: false, value: null, errors: [skirtError("support", waist, "finite world coordinates and reaction")] };
    return {
      success: true,
      value: {
        type: "settled",
        fit: {
          positions: last,
          topology,
          support: "prescribed",
          mass,
          hemHeight,
          reaction,
          clearance: gap,
          waistError,
          seamResidual,
          contactReaction,
          balance,
          speed: drift,
          steps: completed,
        },
      },
    };
  }
}

import {
  AutoMovieCoreSoftMaxIterations,
  AutoMovieCoreSoftMaxSteps,
  AutoMovieCoreGarmentContact as Contact,
} from "@automovie/core";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEnergy } from "./ISkirtEnergy";
import { admitSkirtFit } from "./admitSkirtFit";
import { checkSkirtMaterial } from "./checkSkirtMaterial";
import { inspectSkirtStep } from "./inspectSkirtStep";
import { prepareSkirtEnergy } from "./prepareSkirtEnergy";
import { refineSkirtSupport } from "./refineSkirtSupport";
import { settleSkirt } from "./settleSkirt";
import { skirtEdges } from "./skirtEdges";
import { skirtError } from "./skirtError";

/**
 * Implicit Euler in the translated band frame. The potential already
 * includes gravity. Minimize with an additional lumped inertial energy
 * m |x - x0 - h v0|² / (2 h²), then certify the published world chords.
 */
export function advanceSkirt(
  cut: Skirt.ICut,
  previous: Skirt.IFit,
  support: Skirt.ISupport,
  settings: Skirt.IMaterialSettings,
  step: Skirt.IStep,
): Skirt.Result<Skirt.IResponse> {
  const { duration, velocity, translation, friction } = step;
  const { topology } = cut;
  const start = previous.positions;
  const { masses, rims } = topology;
  const columns = rims[0]!.particles.length;
  const { waist, wearer, clearance } = support;
  const { fabric, iterations, steps, speed, stretch } = settings;
  const errors = checkSkirtMaterial(cut, settings, clearance);
  if (errors.length) return { success: false, value: null, errors };
  if (previous.topology !== topology || velocity.length !== start.length || start.length !== 3 * masses.length ||
      !start.every(Number.isFinite) || !velocity.every(Number.isFinite) || !Number.isFinite(1 / (duration * duration)) ||
      !(duration > 0 &&
        Number.isFinite(duration * duration)) || settings.initial !== undefined || fabric.damping !== 0 ||
      !Number.isFinite(clearance) || !(speed > 0 && Number.isFinite(speed)) ||
      !(stretch >= 0 &&
        Number.isFinite(stretch)) || !(Number.isSafeInteger(steps) &&
        steps > 0 &&
        steps <= AutoMovieCoreSoftMaxSteps) ||
      !(Number.isSafeInteger(iterations) &&
        iterations > 0 &&
        iterations <= AutoMovieCoreSoftMaxIterations))
    return { success: false, value: null, errors: [skirtError("step", duration,
      "a finite motion of the same elastic cut, positive duration and valid solve budget")] };
  const end = step.wearer ?? wearer;
  if (friction && !(wearer && typeof friction.source === "string" && friction.source.trim() &&
      friction.coefficient >= 0 && Number.isFinite(friction.coefficient) &&
      duration * friction.speed > 0 && Number.isFinite(duration * friction.speed)))
    return { success: false, value: null, errors: [skirtError("friction", friction,
      "a wearer, sourced nonnegative coefficient and positive finite transition speed")] };
  if (step.wearer && (!wearer || end!.positions.length !== wearer.positions.length ||
      end!.indices.length !== wearer.indices.length ||
      !Array.prototype.every.call(wearer.indices, (
        i: number,
        j: number,
      ): boolean => i === end!.indices[j])))
    return { success: false, value: null, errors: [skirtError("wearer", duration, "unchanged skin topology")] };
  const target = {
    x: waist.x + translation.x,
    y: waist.y + translation.y,
    z: waist.z + translation.z,
  };
  const shifted: Skirt.ISupport = { waist: target, clearance, wearer: end };
  const indices = topology.indices.map((i) => topology.particles[i]!);
  // Certify the published starting state before translating the private
  // iterate into the new band frame. A pose supplied by a caller may
  // refer to different skin positions even on the same topology.
  const initial = Contact.check({
    cloth: { start, end: start, indices, deviation: 0 },
    wearer: wearer && { start: wearer.positions, end: wearer.positions, indices: wearer.indices, deviation: 0 },
    clearance,
    selfClearance: fabric.thickness,
    activation: 0,
    timeTolerance: 1,
    budget: 1,
  });
  if (!initial.success)
    return { success: false, value: null, errors: initial.errors };
  const edges = skirtEdges(topology);
  const prepared = prepareSkirtEnergy(cut, settings, edges);
  if (!prepared.success) return prepared;
  if (!("inverse" in prepared.value) || !prepared.value.potential)
    return { success: false, value: null, errors: [skirtError("fabric", fabric.id, "an elastic shell")] };
  const inverse = prepared.value.inverse;
  const p = new Float64Array(start.length);
  const entry = new Float64Array(start.length);
  const predicted = new Float64Array(start.length);
  const stiffness = Float64Array.from(
    masses,
    (mass) => mass / (duration * duration),
  );
  const origin = [waist.x, waist.y, waist.z];
  const delta = [translation.x, translation.y, translation.z];
  for (let i: number = 0; i < start.length; ++i) {
    p[i] = start[i]! - origin[i % 3]!;
    entry[i] = start[i]! + delta[i % 3]!;
    predicted[i] = p[i]! + duration * velocity[i]! - delta[i % 3]!;
  }
  if (!p.every(Number.isFinite) || !predicted.every(Number.isFinite) ||
      !entry.every(Number.isFinite) || !stiffness.every((k) => k > 0 && Number.isFinite(k)))
    return { success: false, value: null, errors: [skirtError("prediction", duration, "finite frame and inertia")] };
  for (let i: number = columns; i < masses.length; ++i)
    inverse[i] = 1 / (1 / inverse[i]! + stiffness[i]!);
  const law: ISkirtEnergy = {
    ...prepared.value,
    inertia: { predicted, stiffness },
    sweep: indices,
    friction: friction && wearer && end && friction.coefficient > 0
      ? {
          start,
          from: wearer,
          to: end,
          distance: duration * friction.speed,
          coefficient: friction.coefficient,
          gradient: new Float64Array(start.length),
        }
      : undefined,
  };
  const pins = p.slice(0, 3 * columns);
  let span = 1;
  if (end)
    for (let i: number = 0; i < end.positions.length; ++i)
    span = Math.max(span, Math.abs(end.positions[i]!));
  const guard = 64 * Number.EPSILON * Math.max(1, Math.abs(target.x),
    Math.abs(target.y), Math.abs(target.z), cut.drops.at(-1)!);
  let outcome: Skirt.Result<Skirt.IFit>;
  if (end) outcome = refineSkirtSupport(cut, shifted, end, law, p, pins, edges, indices,
    guard, guard + 128 * Number.EPSILON * span, new Float64Array(p.length), entry);
  else {
    const result = settleSkirt(cut, shifted, law, p, pins, edges, [], guard);
    if (!result.success) return result;
    if (result.value.type !== "settled")
      return { success: false, value: null, errors: [skirtError("support", duration, "a stationary band frame")] };
    outcome =
      admitSkirtFit(result.value.fit, edges, stretch, { cut, support: shifted, settings: law });
  }
  if (!outcome.success) return outcome;
  const fit = outcome.value;
  const face = inspectSkirtStep(indices, start, fit.positions);
  if (face !== null) return { success: false, value: null, errors: [
    skirtError("motion.face", face, "an orientation-preserving step"),
  ] };
  const checked = Contact.check({
    cloth: { start, end: fit.positions, indices, deviation: 0 },
    wearer: wearer && end
      ? {
          start: wearer.positions,
          end: end.positions,
          indices: wearer.indices,
          deviation: 0,
        }
      : undefined,
    clearance,
    selfClearance: fabric.thickness,
    activation: 0,
    timeTolerance: Number.EPSILON,
    budget: 53,
  });
  if (!checked.success)
    return { success: false, value: null, errors: checked.errors };
  const next = fit.positions.map((value, i) => (value - start[i]!) / duration);
  return {
    success: true,
    value: { fit, velocity: next, residual: fit.speed, support: shifted },
  };
}

import {
  AutoMovieCoreGarmentContact,
  AutoMovieCoreGarmentWearer,
  AutoMovieCoreSoftMaxIterations,
  AutoMovieCoreSoftMaxSteps,
} from "@automovie/core";
import type { IAutoMovieArchetypeError, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtPlane } from "./ISkirtPlane";
import { inspectSkirt } from "./inspectSkirt";
import { settleSkirt } from "./settleSkirt";
import { skirtEdges } from "./skirtEdges";
import { skirtError } from "./skirtError";
import { skirtGap } from "./skirtGap";
import { skirtPlanes } from "./skirtPlanes";

/** Arrange the same sewn mid-surface around either support without altering its metric. */
export function fitSkirt(
  cut: Skirt.ICut,
  support: Skirt.ISupport,
  settings: Skirt.ISettings,
): Skirt.Result<Skirt.IFit> {
  const { topology, angles, drops, circumferences } = cut;
  const { waist, wearer, clearance } = support;
  const { iterations, steps, initial, step, compliance, stretch, speed } = settings;
  const errors: IAutoMovieArchetypeError[] = [];
  if (![waist.x, waist.y, waist.z].every(Number.isFinite))
    errors.push(skirtError("waist", waist, "a finite waist centre"));
  if (!(clearance >= 0 && Number.isFinite(clearance)))
    errors.push(skirtError("clearance", clearance, "a finite nonnegative gap"));
  if (!(step > 0 && Number.isFinite(1 / (step * step)) && Number.isFinite(step * step)))
    errors.push(skirtError("step", step, "a positive representable step"));
  if (!(compliance >= 0 && Number.isFinite(compliance)))
    errors.push(skirtError("compliance", compliance, "finite nonnegative compliance"));
  if (!(settings.bendCompliance >= 0 && Number.isFinite(settings.bendCompliance)))
    errors.push(skirtError("bendCompliance", settings.bendCompliance, "finite nonnegative compliance"));
  if (!(Number.isInteger(steps) && steps > 0 && steps <= AutoMovieCoreSoftMaxSteps))
    errors.push(skirtError("steps", steps, "a positive step count within the soft solver budget"));
  if (!(Number.isInteger(iterations) && iterations > 0 && iterations <= AutoMovieCoreSoftMaxIterations))
    errors.push(skirtError("iterations", iterations, "a positive sweep count within the soft solver budget"));
  else if (step > 0 && Number.isFinite(step)) {
    const dt2: number = (step / iterations) ** 2;
    if (!Number.isFinite(1 / dt2) || !Number.isFinite(dt2) ||
        (Number.isFinite(compliance) && !Number.isFinite(compliance / dt2)) ||
        (Number.isFinite(settings.bendCompliance) && !Number.isFinite(settings.bendCompliance / dt2)))
      errors.push(skirtError("step", step, "representable substep compliance"));
  }
  if (!(stretch >= 0 && Number.isFinite(stretch)))
    errors.push(skirtError("stretch", stretch, "a finite nonnegative tensile limit"));
  if (!(speed > 0 && Number.isFinite(speed)))
    errors.push(skirtError("speed", speed, "a positive finite rest speed"));
  if (initial && initial.length !== angles.length * 3)
    errors.push(skirtError("initial", initial.length, "one XYZ triple per particle"));
  if (errors.length) return { success: false, value: null, errors };

  const axis: Skirt.Result<IAutoMovieVector3> = AutoMovieCoreGarmentWearer.leftAxis(wearer?.joints ?? {});
  if (!axis.success) return axis;
  const left: IAutoMovieVector3 = axis.value;
  const columns: number = topology.rims[0]!.particles.length;
  const p: Float64Array = new Float64Array(angles.length * 3);
  // Allow for dot products and translation roundoff and recheck in world space.
  const guard: number = 64 * Number.EPSILON * Math.max(1, Math.abs(waist.x),
    Math.abs(waist.y), Math.abs(waist.z), drops.at(-1)!);
  for (const [row, arc] of circumferences.entries()) {
    const radius: number = arc / (2 * Math.PI);
    for (let j: number = 0; j < columns; ++j) {
      const i: number = row * columns + j;
      p[3 * i + 1] = -drops[row]!;
      if (wearer) continue;
      const lateral: number = radius * Math.sin(angles[i]!);
      const forward: number = radius * Math.cos(angles[i]!);
      p[3 * i] = left.x * lateral - left.z * forward;
      p[3 * i + 2] = left.z * lateral + left.x * forward;
    }
  }
  const planes: ISkirtPlane[] | null = wearer ? skirtPlanes(cut, waist, wearer, left, clearance, p) : [];
  if (!planes) return { success: false, value: null, errors: [skirtError("wearer", waist,
    "an indexed wearer encircling the supplied waist centre")] };
  // Solve the incident separating inequalities on each radial ray. This
  // only sets the initial arrangement and the prescribed waistband points.
  for (const { x, y, z, offset, corners } of planes)
    for (const i of corners) {
      const projection: number = x * p[3 * i]! + z * p[3 * i + 2]!;
      if (!(projection > 0))
        return { success: false, value: null, errors: [skirtError("angles", i, "a star-shaped start")] };
      const scale: number = (offset + clearance + guard - y * p[3 * i + 1]!) / projection;
      if (scale > 1) {
        p[3 * i]! *= scale;
        p[3 * i + 2]! *= scale;
      }
    }
  const pins: Float64Array = p.slice(0, 3 * columns);
  const edges: ISkirtEdge[] = skirtEdges(topology);
  for (const { a, b, rest, bend } of edges)
    if (!bend && a < columns && b < columns) {
      const extension: number = Math.hypot(p[3 * a]! - p[3 * b]!, p[3 * a + 2]! - p[3 * b + 2]!) / rest - 1;
      if (!(extension <= stretch))
        return { success: false, value: null, errors: [skirtError("waist", [a, b, extension],
          "an opening compatible with the prescribed strain limit")] };
    }
  if (initial)
    for (let i: number = 0; i < p.length; i += 3) {
      const x: number = initial[i]! - waist.x;
      const y: number = initial[i + 1]! - waist.y;
      const z: number = initial[i + 2]! - waist.z;
      if (i < pins.length) {
        if (!(Math.hypot(x - pins[i]!, y, z - pins[i + 2]!) <= guard))
          return { success: false, value: null, errors: [skirtError("initial", i / 3, "the prescribed band")] };
      } else {
        if (!(y < 0))
          return { success: false, value: null, errors: [skirtError("initial", i / 3, "a hanging start")] };
        p[i] = x;
        p[i + 1] = y;
        p[i + 2] = z;
      }
    }
  const face: number | null = inspectSkirt(topology, p);
  if (face !== null)
    return { success: false, value: null, errors: [skirtError("initial.face", face, "outward winding")] };
  const gap: number | null = skirtGap(planes, p);
  if (gap !== null && !(gap >= clearance))
    return { success: false, value: null, errors: [skirtError("initial.clearance", gap, "a clear start")] };
  // The retained wedges are lumped along the stitched legs. Check the
  // resulting exterior for self intersections in physical particle order.
  const indices: number[] = topology.indices.map((i: number): number => topology.particles[i]!);
  function inspect(positions: Float64Array): AutoMovieCoreGarmentContact.Result {
    return AutoMovieCoreGarmentContact.check({
      cloth: { start: positions, end: positions, indices, deviation: 0 },
      selfClearance: 0, clearance: 0, activation: 0, timeTolerance: 1, budget: 1,
    });
  }
  const start: AutoMovieCoreGarmentContact.Result = inspect(p);
  if (!start.success) return { success: false, value: null, errors: start.errors };
  const result: Skirt.Result<Skirt.IFit> =
    settleSkirt(cut, support, settings, p, pins, edges, planes, guard);
  if (!result.success) return result;
  const end: AutoMovieCoreGarmentContact.Result = inspect(result.value.positions);
  return end.success ? result : { success: false, value: null, errors: end.errors };
}

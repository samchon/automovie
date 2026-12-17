import {
  AutoMovieCoreGarmentContact,
  AutoMovieCoreGarmentWearer,
  AutoMovieCoreSoftMaxIterations,
  AutoMovieCoreSoftMaxSteps,
} from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtPlane } from "./ISkirtPlane";
import { admitSkirtFit } from "./admitSkirtFit";
import { arrangeSkirt } from "./arrangeSkirt";
import { arrangeSkirtBias } from "./arrangeSkirtBias";
import { arrangeSkirtEnvelope } from "./arrangeSkirtEnvelope";
import { checkSkirtMaterial } from "./checkSkirtMaterial";
import { checkSkirtSupport } from "./checkSkirtSupport";
import { inspectSkirt } from "./inspectSkirt";
import { inspectSkirtStep } from "./inspectSkirtStep";
import { prepareSkirtEnergy } from "./prepareSkirtEnergy";
import { refineSkirtSupport } from "./refineSkirtSupport";
import { settleSkirt } from "./settleSkirt";
import { skirtEdges } from "./skirtEdges";
import { skirtError } from "./skirtError";
import { skirtGap } from "./skirtGap";
import { skirtPlanes } from "./skirtPlanes";

/** Arrange the same sewn mid-surface around either support without altering its metric. */
export function fitSkirt(
  cut: Skirt.ICut,
  support: Skirt.ISupport,
  settings: Skirt.ISettings | Skirt.IMaterialSettings,
  skinRequired: boolean = false,
): Skirt.Result<Skirt.IFit> {
  const { topology, angles, drops, circumferences } = cut;
  const { waist, wearer, clearance } = support;
  const { iterations, steps, initial, stretch, speed } = settings;
  const errors: IAutoMovieArchetypeError[] = [];
  if (skinRequired && (!wearer || !(clearance > 0) ||
      ("compliance" in settings &&
        (!settings.compliance ||
        !settings.bendCompliance))))
    errors.push(skirtError("skin", clearance, "a wearer, positive mid-surface offset and compliant cloth"));
  if (![waist.x, waist.y, waist.z].every(Number.isFinite))
    errors.push(skirtError("waist", waist, "a finite waist centre"));
  if (!(clearance >= 0 && Number.isFinite(clearance)))
    errors.push(skirtError("clearance", clearance, "a finite nonnegative gap"));
  if ("fabric" in settings) {
    errors.push(...checkSkirtMaterial(cut, settings, clearance));
  } else {
    const { step, compliance, bendCompliance, thickness } = settings;
    if ((skinRequired || thickness !== undefined) &&
        !(thickness !== undefined &&
          thickness > 0 &&
          Number.isFinite(thickness) &&
          clearance >= thickness / 2))
      errors.push(skirtError("thickness", thickness, "positive thickness within the mid-surface offset"));
    if (
      !(step > 0 &&
      Number.isFinite(1 / (step * step)) &&
      Number.isFinite(step * step))
    )
      errors.push(skirtError("step", step, "a positive representable step"));
    if (!(compliance >= 0 && Number.isFinite(compliance)))
      errors.push(skirtError("compliance", compliance, "finite nonnegative compliance"));
    if (!(bendCompliance >= 0 && Number.isFinite(bendCompliance)))
      errors.push(skirtError("bendCompliance", bendCompliance, "finite nonnegative compliance"));
  }
  if (
    !(Number.isInteger(steps) &&
    steps > 0 &&
    steps <= AutoMovieCoreSoftMaxSteps)
  )
    errors.push(skirtError("steps", steps, "a positive step count within the soft solver budget"));
  if (
    !(Number.isInteger(iterations) &&
    iterations > 0 &&
    iterations <= AutoMovieCoreSoftMaxIterations)
  )
    errors.push(skirtError("iterations", iterations, "a positive sweep count within the soft solver budget"));
  else if (
    "step" in settings &&
    settings.step > 0 &&
    Number.isFinite(settings.step)
  ) {
    const { step, compliance } = settings;
    const dt2: number = (step / iterations) ** 2;
    if (!Number.isFinite(1 / dt2) || !Number.isFinite(dt2) ||
        (Number.isFinite(compliance) && !Number.isFinite(compliance / dt2)) ||
        (Number.isFinite(settings.bendCompliance) &&
          !Number.isFinite(settings.bendCompliance / dt2)))
      errors.push(skirtError("step", step, "representable substep compliance"));
  }
  if (!(stretch >= 0 && Number.isFinite(stretch)))
    errors.push(skirtError("stretch", stretch, "a finite nonnegative tensile limit"));
  if (!(speed > 0 && Number.isFinite(speed)))
    errors.push(skirtError("speed", speed, "a positive finite rest speed"));
  if (initial && initial.length !== angles.length * 3)
    errors.push(skirtError("initial", initial.length, "one XYZ triple per particle"));
  if (errors.length) return { success: false, value: null, errors };

  const axis: Skirt.Result<IAutoMovieVector3> = AutoMovieCoreGarmentWearer.leftAxis(
    wearer?.joints ?? {},
  );
  if (!axis.success) return axis;
  const left: IAutoMovieVector3 = axis.value;
  const columns: number = topology.rims[0]!.particles.length;
  const p: Float64Array = new Float64Array(angles.length * 3);
  // Allow for dot products and translation roundoff and recheck in world space.
  const guard: number = 64 * Number.EPSILON * Math.max(1, Math.abs(waist.x),
    Math.abs(waist.y), Math.abs(waist.z), drops.at(-1)!);
  // The independent triangle certificate reserves 128 eps times the
  // world span. Place the cloth farther out by that reserve, plus the
  // existing translation guard. Do not loosen the clearance or pin tests.
  let span: number = 1;
  if (wearer)
    for (let i: number = 0; i < wearer.positions.length; ++i)
      span = Math.max(span, Math.abs(wearer.positions[i]!));
  const contactGuard: number = guard + 128 * Number.EPSILON * span;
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
  const edges: ISkirtEdge[] = skirtEdges(topology);
  const contours: IAutoMovieVector2[][] | undefined = !initial && "fabric" in settings
    ? []
    : undefined;
  const envelope = wearer
    ? skirtPlanes(
        cut,
        waist,
        wearer,
        left,
        clearance,
        p,
        edges,
        stretch,
        contours,
      )
    : [];
  if (!envelope) return { success: false, value: null, errors: [skirtError("wearer", waist,
    "an indexed wearer encircling the supplied waist centre")] };
  const planes: ISkirtPlane[] = envelope;
  // Solve the incident separating inequalities on each radial ray. This
  // only sets the initial arrangement and the prescribed waistband points.
  for (const { x, y, z, offset, corners } of planes)
    for (const i of corners) {
      const projection: number = x * p[3 * i]! + z * p[3 * i + 2]!;
      if (!(projection > 0))
        return { success: false, value: null, errors: [skirtError("angles", i, "a star-shaped start")] };
      const scale: number = (offset + clearance + contactGuard -
        y * p[3 * i +
        1]!) /
        projection;
      if (scale > 1) {
        p[3 * i]! *= scale;
        p[3 * i + 2]! *= scale;
      }
    }
  if (contours)
    arrangeSkirtEnvelope(p, columns, contours, edges, planes, clearance + contactGuard, stretch, iterations);
  const radial: Float64Array | undefined = contours ? p.slice() : undefined;
  arrangeSkirt(
    p,
    columns,
    edges,
    planes,
    clearance + contactGuard,
    stretch,
    iterations,
    !!initial,
  );
  const pins: Float64Array = p.slice(0, 3 * columns);
  for (const { a, b, rest, bend } of edges)
    if (!bend && a < columns && b < columns) {
      const extension: number = Math.hypot(p[3 * a]! - p[3 * b]!, p[3 * a + 2]! - p[3 * b + 2]!) / rest -
        1;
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
  const indices: number[] = topology.indices.map(
    (i: number): number => topology.particles[i]!,
  );
  // A sewn, embedded sheet inherits its orientation from the prescribed
  // boundary. A previously settled fold need not face the radial direction.
  const face: number | null = initial && "fabric" in settings
    ? inspectSkirtStep(indices, p, p)
    : inspectSkirt(topology, p);
  if (face !== null)
    return { success: false, value: null, errors: [skirtError("initial.face", face, "outward winding")] };
  const gap: number | null = skirtGap(planes, p);
  if (gap !== null && !(gap >= clearance))
    return { success: false, value: null, errors: [skirtError("initial.clearance", gap, "a clear start")] };
  // The retained wedges are lumped along the stitched legs. Check the
  // resulting exterior for self intersections in physical particle order.
  function inspect(
    positions: Float64Array,
    delivered: boolean,
    collect: boolean = false,
  ): AutoMovieCoreGarmentContact.Result {
    return AutoMovieCoreGarmentContact.check({
      cloth: { start: positions, end: positions, indices, deviation: 0 },
      // The support envelope intentionally excludes e.g. the arms. The
      // delivered cloth must clear the entire skin, including those parts.
      wearer: delivered && wearer ? {
        start: wearer.positions, end: wearer.positions, indices: wearer.indices, deviation: 0,
      } : undefined,
      selfClearance: "fabric" in settings ? settings.fabric.thickness : (settings.thickness ?? 0),
      clearance: delivered ? clearance : 0, timeTolerance: 1, budget: 1,
      collectSupport: collect,
      // Account only for the prescribed outward reserve and the arithmetic
      // guard. A skin patch farther away cannot support the free cloth.
      activation: collect ? contactGuard + guard : 0,
    });
  }
  const start: AutoMovieCoreGarmentContact.Result = inspect(p, false);
  if (!start.success)
    return { success: false, value: null, errors: start.errors };
  const prepared = prepareSkirtEnergy(cut, settings, edges);
  if (!prepared.success) return prepared;
  const law = "inverse" in prepared.value && prepared.value.potential && prepared.value.thickness
    ? { ...prepared.value, sweep: indices }
    : prepared.value;
  const loads: Float64Array | undefined = wearer && "inverse" in law
    ? new Float64Array(p.length)
    : undefined;
  function solve(
    position: Float64Array,
    current: typeof law,
  ): Skirt.Result<Skirt.IFit> {
    if (skinRequired && wearer && loads && "inverse" in current) {
      const world: Float64Array = position.slice();
      for (let i: number = 0; i < position.length; i += 3) {
        world[i]! += waist.x;
        world[i + 1]! += waist.y;
        world[i + 2]! += waist.z;
      }
      return refineSkirtSupport(
        cut,
        support,
        wearer,
        current,
        position,
        pins,
        edges,
        indices,
        guard,
        contactGuard,
        loads,
        world,
      );
    }
    const result = settleSkirt(
      cut,
      support,
      current,
      position,
      pins,
      edges,
      planes,
      contactGuard,
      loads,
    );
    if (!result.success) return result;
    if (result.value.type !== "settled")
      return { success: false, value: null, errors: [skirtError("support", support, "fixed support planes")] };
    const { fit } = result.value;
    const end: AutoMovieCoreGarmentContact.Result = inspect(
      fit.positions,
      true,
      !!loads,
    );
    if (!end.success)
      return { success: false, value: null, errors: end.errors };
    const material = "inverse" in current && current.potential
      ? { cut, support, settings: current, loads }
      : undefined;
    if (!loads) return admitSkirtFit(fit, edges, stretch, material);
    const pairs = end.value.support!;
    const skin = checkSkirtSupport(
      cut,
      settings,
      indices,
      loads,
      pairs,
      clearance,
      fit.positions,
    );
    return admitSkirtFit({ ...fit, skin }, edges, stretch, material);
  }
  const startPose = radial && p.slice();
  const result = solve(p, law);
  if (!radial || !("inverse" in law) || !law.potential) return result;
  // Compare equilibria from the directed and two-bias placements on
  // every complete descent. Both consume the same caller-owned budget.
  // An authored initial state has no alternate history.
  const evidence: unknown = result.success ? result.value :
    result.errors.find((error) => error.path === "stretch" || error.path === "limits")?.value;
  if (!evidence || typeof evidence !== "object" || !("steps" in evidence) ||
      typeof evidence.steps !== "number" || evidence.steps >= steps) return result;
  radial.set(pins);
  arrangeSkirtBias(
    radial,
    columns,
    edges,
    planes,
    clearance + contactGuard,
    stretch,
    iterations,
  );
  if (radial.every((x, i) => x === startPose?.[i])) return result;
  if (inspectSkirt(topology, radial) !== null) return result;
  const margin: number | null = skirtGap(planes, radial);
  if (margin !== null && !(margin >= clearance)) return result;
  for (let i: number = pins.length + 1; i < radial.length; i += 3)
    if (!(radial[i]! < 0)) return result;
  const checked = inspect(radial, false);
  if (!checked.success) return result;
  const other = solve(radial, { ...law, steps: steps - evidence.steps });
  if (!other.success) {
    if (!result.success)
      return { success: false, value: null, errors: [...result.errors, ...other.errors] };
    const spent = other.errors.find((error) => error.path === "steps")?.value;
    if (
      skinRequired &&
      spent &&
      typeof spent === "object" &&
      "spent" in spent &&
      typeof spent.spent === "number"
    )
      return { success: false, value: null, errors: [skirtError("steps",
        { budget: steps, spent: evidence.steps + spent.spent, directed: evidence.steps, symmetric: spent },
        "equilibrium from both arrangements within the shared budget")] };
    return {
      success: true,
      value: { ...result.value, steps, comparison: { status: "unresolved" } },
    };
  }
  const total = evidence.steps + other.value.steps;
  if (!result.success) return { success: true, value: {
    ...other.value, steps: total, comparison: { status: "outside" },
  } };
  const potential = law.potential;
  function energy(fit: Skirt.IFit): number {
    const response = potential.energy(fit.positions);
    if (!response.success) return Infinity;
    let sum = response.value.membrane + response.value.bending;
    for (const [i, mass] of topology.masses.entries())
      sum +=
      mass * 9.80665 * (fit.positions[3 * i + 1]! -
      waist.y);
    return sum;
  }
  const directed = energy(result.value);
  const symmetric = energy(other.value);
  let distance = 0;
  for (let i: number = 0; i < p.length; i += 3)
    distance = Math.max(distance, Math.hypot(result.value.positions[i]! - other.value.positions[i]!,
      result.value.positions[i + 1]! - other.value.positions[i + 1]!, result.value.positions[i + 2]! - other.value.positions[i + 2]!));
  return { success: true, value: {
    // A distinct lower energy minimum does not identify the history
    // of this dressing operation. Preserve the initial thread path.
    ...result.value, steps: total,
    comparison: { status: "settled", directed, symmetric, distance },
  } };
}

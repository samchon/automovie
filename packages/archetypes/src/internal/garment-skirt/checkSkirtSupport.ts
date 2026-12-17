import type { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtPlane } from "./ISkirtPlane";
import { measureSkirtPressure } from "./measureSkirtPressure";
import { prepareSkirtProjection } from "./prepareSkirtProjection";

/**
 * Test support independently of the positioning constraints. Let A
 * collect the skin normals at free corners.
 * Project the required acceleration M^-1 f onto the polar cone A v <= 0
 * in the mass metric. Stationarity gives M v = f - A^T lambda, with
 * nonnegative lambda. Thus v is the remaining acceleration after the
 * best compressive contact forces (Moreau's cone decomposition).
 */
export function checkSkirtSupport(
  cut: Skirt.ICut,
  settings: Skirt.IEquilibrium,
  indices: readonly number[],
  loads: Float64Array,
  contacts: readonly Contact.ISupport[],
  offset: number,
  positions?: Float64Array,
): Skirt.ISkinBalance {
  const { masses, rims } = cut.topology;
  const columns: number = rims[0]!.particles.length;
  const inverse: Float64Array = Float64Array.from(masses, (m) => 1 / m);
  const residual: Float64Array = new Float64Array(loads.length);
  for (let i: number = 3 * columns; i < loads.length; ++i)
    residual[i] = loads[i]! / masses[Math.floor(i / 3)]!;
  const polar: ISkirtPlane[] = contacts.map(({ cloth, normal }) => ({
    x: -normal.x,
    y: -normal.y,
    z: -normal.z,
    offset: 0,
    weights: cloth.weights,
    corners: indices.slice(3 * cloth.face, 3 * cloth.face + 3),
  }));
  // This projection acts on accelerations with a mass metric. Its
  // multipliers already have units of force, unlike position corrections.
  const reactions = settings.measurePressure && positions
    ? new Float64Array(contacts.length)
    : undefined;
  const project = prepareSkirtProjection(
    masses.length,
    columns,
    polar,
    0,
    0,
    inverse,
    0,
    reactions,
  );
  const resolved = project(residual) &&
    reactions?.every((v) => v >= 0 && Number.isFinite(v)) !== false;
  let peak: number = 0;
  let vertical: number = 0;
  for (let i: number = 3 * columns; i < residual.length; i += 3) {
    peak =
      Math.max(peak, Math.hypot(residual[i]!, residual[i + 1]!, residual[i + 2]!));
    const mass: number = masses[i / 3]!;
    vertical += mass * (loads[i + 1]! / mass - residual[i + 1]!);
  }
  const drift: number = peak * Math.sqrt(cut.drops.at(-1)! / 9.80665);
  let nearest: number | null = null;
  for (const { gap } of contacts)
    if (nearest === null || gap + offset < nearest) nearest = gap + offset;
  const balanced = resolved && drift <= settings.speed;
  const pressure = balanced && settings.measurePressure && reactions && positions
    ? measureSkirtPressure(indices, positions, columns, polar, reactions)
    : undefined;
  return {
    status: balanced ? "balanced" : "unresolved",
    ...(pressure && { pressure }),
    contacts: contacts.length,
    acceleration: peak,
    vertical,
    nearest,
  };
}

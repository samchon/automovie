import type { AutoMovieCoreGarmentContact as Contact } from "@automovie/core";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtFriction } from "./ISkirtFriction";
import type { ISkirtPlane } from "./ISkirtPlane";
import { measureSkirtPressure } from "./measureSkirtPressure";
import { prepareSkirtProjection } from "./prepareSkirtProjection";
import { skirtContactDrag } from "./skirtContactDrag";

/**
 * Test support independently of the positioning constraints. Let A
 * collect the skin normals plus any prescribed sliding drag at free corners.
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
  friction?: ISkirtFriction,
): Skirt.ISkinBalance {
  const { masses, rims } = cut.topology;
  const columns: number = rims[0]!.particles.length;
  const inverse: Float64Array = Float64Array.from(masses, (m) => 1 / m);
  const residual: Float64Array = new Float64Array(loads.length);
  // Remove the lagged friction used to find this candidate. Recover
  // loads afresh along the current normal plus its measured slip law.
  for (let i: number = 3 * columns; i < loads.length; ++i)
    residual[i] =
      (loads[i]! -
      (friction?.gradient[i] ??
      0)) / masses[Math.floor(i / 3)]!;
  const drag = friction && positions
    ? contacts.map((pair) =>
        skirtContactDrag(friction, positions, indices, pair),
      )
    : undefined;
  const polar: ISkirtPlane[] = contacts.map(({ cloth, normal }, i) => ({
    x: (drag?.[i]?.x ?? 0) - normal.x,
    y: (drag?.[i]?.y ?? 0) - normal.y,
    z: (drag?.[i]?.z ?? 0) - normal.z,
    offset: 0,
    weights: cloth.weights,
    corners: indices.slice(3 * cloth.face, 3 * cloth.face + 3),
  }));
  // This projection acts on accelerations with a mass metric. Its
  // multipliers already have units of force, unlike position corrections.
  const reactions = (settings.measurePressure || drag) && positions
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
  const resolved = drag?.every((d) => Number.isFinite(d.work)) !== false && project(residual) &&
    reactions?.every((v) => v >= 0 && Number.isFinite(v)) !== false;
  let peak: number = 0;
  let vertical: number = 0;
  for (let i: number = 3 * columns; i < residual.length; i += 3) {
    peak =
      Math.max(peak, Math.hypot(residual[i]!, residual[i + 1]!, residual[i + 2]!));
    const mass: number = masses[i / 3]!;
    vertical +=
      mass * ((loads[i + 1]! -
      (friction?.gradient[i + 1] ??
      0)) / mass -
      residual[i + 1]!);
  }
  const drift: number = peak * Math.sqrt(cut.drops.at(-1)! / 9.80665);
  let nearest: number | null = null;
  for (const { gap } of contacts)
    if (nearest === null || gap + offset < nearest) nearest = gap + offset;
  const balanced = resolved && drift <= settings.speed;
  const pressure = balanced && settings.measurePressure && reactions && positions
    ? measureSkirtPressure(indices, positions, columns, polar, reactions)
    : undefined;
  let dissipation = 0;
  if (friction && drag && reactions && resolved) {
    // Lag only the tangential load during the next descent. The actual
    // witnesses, relative motion and force balance are checked again.
    const g = friction.gradient;
    g.fill(0);
    for (const [i, amount] of reactions.entries()) {
      if (amount === 0) continue;
      const { cloth } = contacts[i]!;
      const d = drag[i]!;
      dissipation += d.work * amount;
      for (let k: number = 0; k < 3; ++k) {
        const j = 3 * indices[3 * cloth.face + k]!;
        // The band carries the whole load of its prescribed corners.
        // They have no independent normal or tangential force unknown.
        if (j < 3 * columns) continue;
        const weight = amount * cloth.weights[k]!;
        g[j]! += weight * d.x;
        g[j + 1]! += weight * d.y;
        g[j + 2]! += weight * d.z;
      }
    }
    if (!Number.isFinite(dissipation) || !g.every(Number.isFinite)) {
      g.fill(0);
      return {
        status: "unresolved",
        contacts: contacts.length,
        acceleration: peak,
        vertical,
        nearest,
      };
    }
  }
  return {
    status: balanced ? "balanced" : "unresolved",
    ...(pressure && { pressure }),
    ...(balanced && drag && { dissipation }),
    contacts: contacts.length,
    acceleration: peak,
    vertical,
    nearest,
  };
}

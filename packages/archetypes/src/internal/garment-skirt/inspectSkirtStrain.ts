import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtEnergy } from "./ISkirtEnergy";
import { measureSkirtStrain } from "./measureSkirtStrain";

/** Resolve the incident faces and holding loads at a rejected edge. */
export function inspectSkirtStrain(
  cut: Skirt.ICut,
  waist: IAutoMovieVector3,
  settings: Pick<ISkirtEnergy, "potential">,
  positions: Float64Array,
  edge?: ISkirtEdge,
  loads?: Float64Array,
  strain = settings.potential && measureSkirtStrain(cut, positions, edge),
) {
  if (!edge || !settings.potential || !strain) return undefined;
  const { masses, rims } = cut.topology;
  const gradient: Float64Array = loads ?? new Float64Array(positions.length);
  if (!loads) {
    const p: Float64Array = positions.slice();
    for (let i: number = 0; i < p.length; i += 3) {
      p[i]! -= waist.x;
      p[i + 1]! -= waist.y;
      p[i + 2]! -= waist.z;
    }
    // A later, incomplete solve may have replaced the earlier loads.
    const measured = settings.potential.evaluate(p, gradient);
    if (!measured.success) return undefined;
    for (let i: number = 0; i < masses.length; ++i)
      gradient[3 * i + 1]! += masses[i]! * 9.80665;
  }
  // External load in newtons required to balance elastic forces and gravity.
  const required = [edge.a, edge.b].map((i) => ({
    vertex: i,
    pin: i < rims[0]!.particles.length,
    x: gradient[3 * i]!,
    y: gradient[3 * i + 1]!,
    z: gradient[3 * i + 2]!,
  }));
  if (
    !strain.faces.length ||
    !required.every(({ x, y, z }) => [x, y, z].every(Number.isFinite))
  )
    return undefined;
  return { ...strain, required };
}

import { AutoMovieGeometryPhysicalMassPropertiesOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieRigMass,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsContentsWeighing } from "@automovie/physics";

import type { IMassPart } from "./IMassPart";
import { MASS_READING } from "./MASS_READING";
import { refuseMass } from "./refuseMass";

/**
 * List the links of bodies that weigh something, each with its principal axes.
 *
 * A tensor of inertia sums the mass times the squared distance from an axis. The sum
 * along an axis is half the trace less the moment about it.
 *
 * @param valuesOf Gives the value of each coordinate of a body at the second that is asked for, by
 *   which its vessels are full.
 */
export function listMassParts(
  staging: IAutoMovieResolvedStaging,
  bodies: Int32Array,
  valuesOf: (body: number) => ArrayLike<number>,
): IAutoMovieStagingResult<readonly IMassPart[]> {
  const parts: IMassPart[] = [];
  for (const body of bodies) {
    const { id, rig } = staging.bodies[body]!;
    const rested: IAutoMovieRigMass[] = [];
    for (const { id: name } of rig.links) {
      const stated: IAutoMovieRigMass | null = rig.rig.links.find((one) => one.id === name)?.mass ??
        null;
      if (!stated)
        return refuseMass(MASS_READING, "missing", body, `The mass of ${name}`, `The rig of ${id} does not state what ${name} weighs, so nobody can tell whether ${id} stays on its contacts.`, `State the mass of ${name}, 0 kilograms when it has none.`);
      rested.push(stated);
    }
    const values: ArrayLike<number> = valuesOf(body);
    const masses: readonly IAutoMovieRigMass[] = AutoMoviePhysicsContentsWeighing.weigh(
      { rig, masses: rested, read: (coordinate) => values[coordinate]! },
    );
    for (const [link, { mass, centre, moments: { x, y, z }, products }] of masses.entries()) {
      if (mass === 0) continue;
      const rows: number[][] = [
        [x, products.z, products.y],
        [products.z, y, products.x],
        [products.y, products.x, z],
      ];
      const turned = x + y + z > 0
        ? AutoMovieGeometryPhysicalMassPropertiesOperations.physicalPrincipalAxes(
            rows,
          )
        : null;
      const half: number = (x + y + z) / 2;
      parts.push({
        body,
        link,
        mass,
        at: {
          position: centre,
          rotation: turned?.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
        },
        spread: turned
          ? {
              x: half - turned.moments.x,
              y: half - turned.moments.y,
              z: half - turned.moments.z,
            }
          : { x: 0, y: 0, z: 0 },
      });
    }
  }
  if (!parts.length)
    return refuseMass(MASS_READING, "missing", 0, "Bodies that weigh more than 0 kilograms", "Nothing among the bodies has a mass, and a mass of 0 cannot tip over.", "State the mass of at least one link.");
  return { success: true, value: parts };
}

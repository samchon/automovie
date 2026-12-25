import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";

/**
 * The density of a cold cabinet's wall of this thickness, kilograms per cubic
 * metre: foam between a steel skin of 0.6 mm and a polystyrene liner of 1 mm.
 * Both sheets are estimates, and weigh more in a thinner wall.
 */
export function insulatedDensity(wall: number): number {
  return (
    MATERIAL_DENSITIES.polyurethaneFoam +
    (MATERIAL_DENSITIES.steel * 0.0006) / wall +
    (MATERIAL_DENSITIES.polystyrene * 0.001) / wall
  );
}

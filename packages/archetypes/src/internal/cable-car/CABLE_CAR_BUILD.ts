import type { AutoMovieArchetypeCableCar } from "../../models/vehicles/rail/AutoMovieArchetypeCableCar";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { shellDensity } from "../vehicle-structures/shellDensity";

/** The build of a cable car. The sizes are estimates that an author can state over. */
export const CABLE_CAR_BUILD: AutoMovieArchetypeCableCar.IBuild = {
  swing: 45,
  grip: { width: 1.6, height: 1.4, depth: 4 },
  glazing: 0.35,
  // Boards of 15 mm round an empty box of some 40 cm.
  bench: shellDensity(MATERIAL_DENSITIES.birch, 0.1),
};

import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { VEHICLE_LENS_LIGHT } from "./VEHICLE_LENS_LIGHT";

/** The build of a motorcycle and a scooter. The sizes are estimates that an author can state over. */
export const MOTORCYCLE_BUILD: Readonly<AutoMovieArchetypeMotorcycle.IBuild> = {
  bodyDensity: 1000,
  footrest: { clear: 0.025, depth: 0.03 },
  lamps: {
    // Shallow and low enough to stay behind the steering stem that leans over a shield.
    shell: [0.15, 0.12, 0.045],
    head: [0.14, 0.11, 0.01],
    tail: [0.12, 0.045, 0.02],
    indicator: [0.045, 0.035, 0.03],
    underShield: 0.15,
    underBar: 0.05,
    beam: { intensity: 12000, range: 60, cone: 30, full: 8 },
    lenses: VEHICLE_LENS_LIGHT,
  },
};

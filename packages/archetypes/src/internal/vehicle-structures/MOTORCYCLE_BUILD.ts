import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";

/** The build of a motorcycle and a scooter. All of it is authored: none was measured. */
export const MOTORCYCLE_BUILD: Readonly<AutoMovieArchetypeMotorcycle.IBuild> = {
  bodyDensity: 1000,
  footrest: { clear: 0.025, depth: 0.03 },
  lamps: {
    shell: [0.15, 0.12, 0.06],
    head: [0.14, 0.11, 0.01],
    tail: [0.12, 0.045, 0.02],
    indicator: [0.045, 0.035, 0.03],
    underShield: 0.1,
    underBar: 0.05,
    beam: { intensity: 12000, range: 60, cone: 30, full: 8 },
  },
};

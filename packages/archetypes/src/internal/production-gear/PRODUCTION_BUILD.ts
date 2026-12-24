import type { AutoMovieArchetypeProductionGear } from "../../models/props/instrument/AutoMovieArchetypeProductionGear";

/** The build of each kind. All of it is authored: none was measured. */
export const PRODUCTION_BUILD: AutoMovieArchetypeProductionGear.IBuild = {
  sticks: { stripes: 4, stripe: 0.1, lean: 0.03, bolt: 0.24 },
  sleeve: { length: 0.15, diameter: 1.4, upper: 0.25 },
  collar: 1.24,
  capsule: [
    { at: 0, width: 0.7 },
    { at: 0.08, width: 1 },
    { at: 0.88, width: 1 },
    { at: 0.97, width: 0.75 },
    { at: 1, width: 0.4 },
  ],
  leg: { pivot: 0.5, upper: 0.6, lower: 0.45, rod: 0.7 },
  head: {
    base: 1.4,
    baseHeight: 0.6,
    neck: 0.7,
    drum: 1.2,
    plate: 2,
    thickness: 0.3,
  },
  handle: { rod: 0.3, sleeve: 0.56, sleeveFrom: 0.64, fall: 2 },
  lens: { barrel: 0.84, glass: 0.76, hood: 0.2, ring: 0.35, ringLength: 0.25 },
  finder: { aside: 0.35, width: 0.3, height: 0.3, depth: 0.4 },
};

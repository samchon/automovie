import type { IAutoMovieModelVehicle } from "@automovie/interface";

import type { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";

type Affordance = AutoMovieArchetypeBoat.Affordance;
type Dimension = AutoMovieArchetypeBoat.Dimension;
type Law = IAutoMovieModelVehicle.ILaw<Dimension>;

const STEM: Law = { law: { terms: [{ factor: 0.5, powers: { length: 1 } }] } };
const STERN: Law = { law: { terms: [{ factor: -0.5, powers: { length: 1 } }] } };
const PORT: Law = { law: { terms: [{ factor: 0.5, powers: { beam: 1 } }] } };
const STARBOARD: Law = { law: { terms: [{ factor: -0.5, powers: { beam: 1 } }] } };
const BLADE: Law = { law: { terms: [{ factor: 1, powers: { bladeLength: 1 } }] } };

/**
 * The boat's waterline at the stem, the stern and either side amidships, and a
 * rowboat's one rower with their two oars: each oar's lock, handle and blade
 * read from its oarlock, oar, handle and blade-tip sites, its blade the drawn
 * blade length.
 */
export const BOAT_VEHICLE: IAutoMovieModelVehicle.IHull<Affordance, Dimension> =
  {
    type: "hull",
    samples: [
      { x: 0, y: 0, z: STEM },
      { x: 0, y: 0, z: STERN },
      { x: PORT, y: 0, z: 0 },
      { x: STARBOARD, y: 0, z: 0 },
    ],
    rowers: [
      {
        oars: (["left", "right"] as const).map((name) => ({
          sweep: `${name}Oarlock` as const,
          dip: `${name}Oar` as const,
          handle: `${name}Handle` as const,
          tip: `${name}BladeTip` as const,
          blade: BLADE,
        })),
      },
    ],
  };

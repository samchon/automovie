import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";

/** The build of a road bicycle. All of it but the chain's pitch, half an inch, is authored. */
export const BICYCLE_BUILD: Readonly<AutoMovieArchetypeBicycle.IBuild> = {
  crank: 0.02,
  axle: 0.009,
  pedal: 0.02,
  grip: 0.12,
  saddle: { thick: 0.03, wide: 0.3, nose: 0.3 },
  tubes: { bracket: 1.25, head: 1.15, steerer: 0.7, top: 0.75, stays: 0.8 },
  chain: { pitch: 0.0127, plate: 0.003, link: 0.004, arms: 5, ring: 0.8, reach: 0.85 },
};

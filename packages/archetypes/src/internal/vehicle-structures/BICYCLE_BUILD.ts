import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";

/**
 * The build of a road bicycle, estimated but for two figures: the chain's
 * pitch, half an inch, and the common road stem's rise of -6 degrees
 * (BikeRadar, Bike stems explained,
 * https://www.bikeradar.com/advice/buyers-guides/bike-stems; Syncros RR 2.0
 * road stem, 70 to 130 mm at -6 degrees,
 * https://bike-components.de/en/Syncros/RR-2-0-31-8-Stem-p87132).
 */
export const BICYCLE_BUILD: Readonly<AutoMovieArchetypeBicycle.IBuild> = {
  crank: 0.02,
  axle: 0.009,
  pedal: 0.02,
  grip: 0.12,
  stemRise: -6,
  seatTube: 0.72,
  saddle: { thick: 0.03, wide: 0.3, nose: 0.3 },
  tubes: {
    bracket: 1.25,
    head: 1.15,
    steerer: 0.7,
    top: 0.75,
    stays: 0.8,
    foot: 1,
    neck: 1.25,
    down: 3,
  },
  chain: {
    pitch: 0.0127,
    plate: 0.003,
    link: 0.004,
    width: 0.007,
    waist: 0.7,
    arms: 5,
    ring: 0.8,
    reach: 0.85,
  },
};

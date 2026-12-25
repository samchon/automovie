import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";

/** The build of a coaster car. The sizes are estimates that an author can state over. */
export const COASTER_CAR_BUILD: Readonly<AutoMovieArchetypeEnvironmentRide.ICarBuild> = {
  floor: 0.11,
  panel: 0.05,
  back: 0.13,
  front: 0.2,
  seatBehind: 0.2,
  boardingAhead: 0.16,
  threshold: 0.2,
  ground: 0.03,
  wheelRoom: { beside: 0.01, above: 0.005 },
  wheelbase: 0.64,
  bar: 0.02,
  lap: { beside: 0.03, ahead: 0.32, over: 0.05, turn: 60 },
};

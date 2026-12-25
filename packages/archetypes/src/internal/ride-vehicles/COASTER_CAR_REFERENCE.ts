import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";

/**
 * A single-seat scenic car, metres. No maker's sheet of one was read; every
 * figure is an estimate, for one adult on rails 1.2 m apart.
 */
export const COASTER_CAR_REFERENCE: Readonly<
  Record<AutoMovieArchetypeEnvironmentRide.CarDimension, number>
> = {
  width: 1.16,
  length: 1.58,
  floorHeight: 0.38,
  seatWidth: 0.58,
  seatDepth: 0.45,
  seatHeight: 0.43,
  backHeight: 0.445,
  seatAside: 0.04,
  panelHeight: 0.28,
  boardingDepth: 0.8,
  wheelDiameter: 0.2,
  wheelWidth: 0.05,
  lapHeight: 0.18,
};

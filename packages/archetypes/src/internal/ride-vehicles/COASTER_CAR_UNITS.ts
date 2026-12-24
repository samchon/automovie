import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";

/** Each size's unit. */
export const COASTER_CAR_UNITS: Readonly<
  Record<AutoMovieArchetypeEnvironmentRide.CarDimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  floorHeight: "m",
  seatWidth: "m",
  seatDepth: "m",
  seatHeight: "m",
  backHeight: "m",
  seatAside: "m",
  panelHeight: "m",
  boardingDepth: "m",
  wheelDiameter: "m",
  wheelWidth: "m",
  lapHeight: "m",
};

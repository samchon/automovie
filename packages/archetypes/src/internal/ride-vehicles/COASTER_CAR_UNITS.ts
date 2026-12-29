import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCoasterCar } from "../../models/vehicles/land/AutoMovieArchetypeCoasterCar";

/** Each size's unit. */
export const COASTER_CAR_UNITS: Readonly<
  Record<AutoMovieArchetypeCoasterCar.CarDimension, AutoMovieModelUnit>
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

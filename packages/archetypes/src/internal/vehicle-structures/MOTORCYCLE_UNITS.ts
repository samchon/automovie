import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const MOTORCYCLE_UNITS: Readonly<
  Record<AutoMovieArchetypeMotorcycle.Dimension, AutoMovieModelUnit>
> = {
  seatHeight: "m",
  wheelbase: "m",
  width: "m",
  wheelDiameter: "m",
  frontWheelDiameter: "m",
  gripDiameter: "m",
  footrestHeight: "m",
  seatWidth: "m",
  seatDepth: "m",
  pegRadius: "m",
  forkRise: "m",
  forkBack: "m",
  mass: "kg",
};

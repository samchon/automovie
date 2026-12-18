import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const WHEELCHAIR_RECIPE_UNITS: Readonly<
  Record<AutoMovieArchetypeWheelchair.Dimension, AutoMovieModelUnit>
> = {
  seatWidth: "m",
  seatDepth: "m",
  seatHeight: "m",
  backHeight: "m",
  backAngle: "degrees",
  armHeight: "m",
  footDrop: "m",
  wheelDiameter: "m",
  casterDiameter: "m",
  length: "m",
  width: "m",
  height: "m",
  mass: "kg",
};

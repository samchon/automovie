import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";

/** Each dimension's unit. */
export const CANOE_PADDLE_UNITS: Readonly<
  Record<AutoMovieArchetypeCanoePaddle.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  bladeLength: "m",
  bladeWidth: "m",
  gripSetback: "m",
  mass: "kg",
  shaftDiameter: "m",
  gripLength: "m",
  topGripLength: "m",
  topGripDiameter: "m",
  bladeThickness: "m",
  bladeRidge: "m",
};

import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";

/** Each dimension's unit. */
export const KAYAK_PADDLE_UNITS: Readonly<
  Record<AutoMovieArchetypeKayakPaddle.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  bladeLength: "m",
  bladeWidth: "m",
  gripSpacing: "m",
  mass: "kg",
  shaftDiameter: "m",
  gripLength: "m",
  bladeThickness: "m",
  bladeRidge: "m",
  ferruleLength: "m",
  featherTurn: "degrees",
};

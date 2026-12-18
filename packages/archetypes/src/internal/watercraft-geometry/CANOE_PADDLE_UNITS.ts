import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";

/** Units for the paddle envelope, blade size and mass. */
export const CANOE_PADDLE_UNITS: Readonly<
  Record<AutoMovieArchetypeCanoePaddle.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  bladeLength: "m",
  bladeWidth: "m",
  mass: "kg",
};

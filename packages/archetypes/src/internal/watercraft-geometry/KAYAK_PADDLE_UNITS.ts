import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";

/** Units for the adjustable overall length, fixed blade size and mass. */
export const KAYAK_PADDLE_UNITS: Readonly<
  Record<AutoMovieArchetypeKayakPaddle.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  bladeLength: "m",
  bladeWidth: "m",
  mass: "kg",
};

import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeKayakPaddle } from "../../vehicles/water/AutoMovieArchetypeKayakPaddle";

/** Units for the adjustable overall length, fixed blade size and mass. */
export const KAYAK_PADDLE_UNITS: Readonly<
  Record<AutoMovieArchetypeKayakPaddle.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  bladeLength: "m",
  bladeWidth: "m",
  mass: "kg",
};

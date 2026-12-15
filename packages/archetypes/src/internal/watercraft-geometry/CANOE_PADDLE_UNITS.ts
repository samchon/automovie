import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCanoePaddle } from "../../vehicles/water/AutoMovieArchetypeCanoePaddle";

/** Units for the paddle envelope, blade size and mass. */
export const CANOE_PADDLE_UNITS: Readonly<
  Record<AutoMovieArchetypeCanoePaddle.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  bladeLength: "m",
  bladeWidth: "m",
  mass: "kg",
};

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSeat } from "../../furniture/AutoMovieArchetypeSeat";

/** Units used for the seat geometry and mass draws. */
export const CREATE_SEAT_UNITS: Readonly<
  Record<AutoMovieArchetypeSeat.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  seatHeight: "m",
  seatDepth: "m",
  seatWidth: "m",
  backHeight: "m",
  armHeight: "m",
  footrestDrop: "m",
  mass: "kg",
};

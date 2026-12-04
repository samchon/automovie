import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSeat } from "../../../furniture/AutoMovieArchetypeSeat";

export const UNITS: Readonly<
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

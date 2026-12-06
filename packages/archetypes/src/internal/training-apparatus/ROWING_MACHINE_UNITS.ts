import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRowingMachine } from "../../gym/AutoMovieArchetypeRowingMachine";

/** Each rowing machine dimension's unit. */
export const ROWING_MACHINE_UNITS: Readonly<
  Record<AutoMovieArchetypeRowingMachine.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  seatHeight: "m",
  length: "m",
  width: "m",
  handleWidth: "m",
  mass: "kg",
};

import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTent } from "../../nature/AutoMovieArchetypeTent";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const TENT_UNITS: Readonly<
  Record<AutoMovieArchetypeTent.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  ridge: "m",
  centre: "m",
  wall: "m",
  base: "m",
  endWidth: "m",
  door: "m",
  doorWidth: "m",
  innerWidth: "m",
  innerHeight: "m",
  mass: "kg",
};

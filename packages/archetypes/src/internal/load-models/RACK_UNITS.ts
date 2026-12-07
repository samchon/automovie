import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRack } from "../../gym/AutoMovieArchetypeRack";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const RACK_UNITS: Readonly<
  Record<AutoMovieArchetypeRack.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  width: "m",
  rest: "m",
  mass: "kg",
};

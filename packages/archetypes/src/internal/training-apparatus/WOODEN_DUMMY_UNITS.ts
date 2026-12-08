import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeWoodenDummy } from "../../gym/AutoMovieArchetypeWoodenDummy";

/** Each wooden dummy dimension's unit. */
export const WOODEN_DUMMY_UNITS: Readonly<
  Record<AutoMovieArchetypeWoodenDummy.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  diameter: "m",
  arm: "m",
  leg: "m",
  shoulder: "m",
  mass: "kg",
};

import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeArrow } from "../../archery/AutoMovieArchetypeArrow";

/** Each arrow dimension's unit, shared by its band and read model figures. */
export const ARROW_UNITS: Readonly<
  Record<AutoMovieArchetypeArrow.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  diameter: "m",
  mass: "kg",
};

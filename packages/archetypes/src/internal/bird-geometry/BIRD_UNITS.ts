import type { AutoMovieArchetypeBird } from "../../animals/wildlife/AutoMovieArchetypeBird";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** The unit of each bird dimension. */
export const BIRD_UNITS: Readonly<
  Record<AutoMovieArchetypeBird.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  span: "m",
  mass: "kg",
};

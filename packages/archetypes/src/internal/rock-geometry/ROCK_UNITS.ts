import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeRock } from "../../nature/AutoMovieArchetypeRock";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const ROCK_UNITS: Readonly<Record<AutoMovieArchetypeRock.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  diameter: "m",
  gravity: "",
};

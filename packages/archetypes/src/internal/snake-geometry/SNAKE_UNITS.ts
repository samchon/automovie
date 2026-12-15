import type { AutoMovieArchetypeSnake } from "../../animals/wildlife/AutoMovieArchetypeSnake";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** The unit of each snake dimension. */
export const SNAKE_UNITS: Readonly<
  Record<AutoMovieArchetypeSnake.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  mass: "kg",
};

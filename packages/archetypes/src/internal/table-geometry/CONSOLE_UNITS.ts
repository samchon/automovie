import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeConsole } from "../../furniture/AutoMovieArchetypeConsole";

/** Metres for width and height, kilograms for the model mass. */
export const CONSOLE_UNITS: Readonly<
  Record<AutoMovieArchetypeConsole.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  height: "m",
  mass: "kg",
};

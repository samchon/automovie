import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTrampoline } from "../../gym/AutoMovieArchetypeTrampoline";

/** Each trampoline dimension's unit. */
export const TRAMPOLINE_UNITS: Readonly<
  Record<AutoMovieArchetypeTrampoline.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  height: "m",
  width: "m",
  length: "m",
  mass: "kg",
};

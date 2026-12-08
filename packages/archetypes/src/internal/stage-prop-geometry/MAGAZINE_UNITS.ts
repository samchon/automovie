import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeMagazine } from "../../weapons/AutoMovieArchetypeMagazine";

/** Each magazine dimension's unit. */
export const MAGAZINE_UNITS: Readonly<
  Record<AutoMovieArchetypeMagazine.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  width: "m",
  depth: "m",
  mass: "kg",
};

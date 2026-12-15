import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSki } from "../../sport/equipment/AutoMovieArchetypeSki";

/** Each ski dimension's unit, which its band and any model's figure share. */
export const SKI_UNITS: Readonly<
  Record<AutoMovieArchetypeSki.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  thickness: "m",
  mass: "kg",
};

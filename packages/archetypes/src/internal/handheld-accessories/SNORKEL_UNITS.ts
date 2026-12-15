import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSnorkel } from "../../props/equipment/AutoMovieArchetypeSnorkel";

/** Units for the tube's vertical rise and mass. */
export const SNORKEL_UNITS: Readonly<
  Record<AutoMovieArchetypeSnorkel.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  mass: "kg",
};

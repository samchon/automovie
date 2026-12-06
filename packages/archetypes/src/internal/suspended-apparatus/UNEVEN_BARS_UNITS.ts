import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeUnevenBars } from "../../gym/AutoMovieArchetypeUnevenBars";

/** Metres for the uneven bars' geometry and kilograms for the model's mass. */
export const UNEVEN_BARS_UNITS: Readonly<
  Record<
    AutoMovieArchetypeUnevenBars.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  diameter: "m",
  lowHeight: "m",
  highHeight: "m",
  diagonal: "m",
  mass: "kg",
};

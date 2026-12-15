import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeNecklace } from "../../props/equipment/AutoMovieArchetypeNecklace";

/** Units for the saved loop perimeter, breadth, disc diameter and mass. */
export const NECKLACE_UNITS: Readonly<
  Record<AutoMovieArchetypeNecklace.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  breadth: "m",
  disc: "m",
  mass: "kg",
};

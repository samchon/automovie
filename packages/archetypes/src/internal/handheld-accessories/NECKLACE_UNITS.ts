import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeNecklace } from "../../props/equipment/AutoMovieArchetypeNecklace";

/** Units for the saved loop perimeter, breadth, disc diameter and mass. */
export const NECKLACE_UNITS: Readonly<
  Record<AutoMovieArchetypeNecklace.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  breadth: "m",
  disc: "m",
  mass: "kg",
};

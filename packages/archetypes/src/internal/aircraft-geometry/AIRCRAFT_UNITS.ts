import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";

/** The unit of each aircraft dimension. */
export const AIRCRAFT_UNITS: Readonly<
  Record<AutoMovieArchetypeAircraft.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  span: "m",
  height: "m",
  mass: "kg",
};

import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSpacecraft } from "../../../../templates/vehicles/AutoMovieArchetypeSpacecraft";

/** Units of the controlled dimensions and derived mass. */
export const SPACECRAFT_UNITS: Readonly<
  Record<AutoMovieArchetypeSpacecraft.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  cabinHeight: "m",
  hatchWidth: "m",
  hatchHeight: "m",
  walkwayLength: "m",
  mass: "kg",
};

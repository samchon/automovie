import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeJellyfish } from "../../models/animals/aquatic/AutoMovieArchetypeJellyfish";

/** Units of the measurements. */
export const JELLYFISH_UNITS: Readonly<
  Record<AutoMovieArchetypeJellyfish.Dimension, AutoMovieModelUnit>
> = {
  bellDiameter: "m",
  bellHeight: "m",
  bellWall: "m",
  tentacleLength: "m",
  mass: "kg",
};

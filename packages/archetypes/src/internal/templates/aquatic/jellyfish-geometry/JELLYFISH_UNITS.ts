import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeJellyfish } from "../../../../templates/animals/AutoMovieArchetypeJellyfish";

/** Units of the measurements. */
export const JELLYFISH_UNITS: Readonly<
  Record<AutoMovieArchetypeJellyfish.DrawKey, AutoMovieModelUnit>
> = {
  bellDiameter: "m",
  bellHeight: "m",
  bellWall: "m",
  tentacleLength: "m",
  mass: "kg",
  arms: "",
  armLinks: "",
  tentacles: "",
  tentacleLinks: "",
};

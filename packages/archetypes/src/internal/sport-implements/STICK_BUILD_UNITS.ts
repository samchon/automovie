import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";

/**
 * The units of the recorded stick dimensions.
 */
export const STICK_BUILD_UNITS: Readonly<
  Record<AutoMovieArchetypeStick.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  head: "m",
  reach: "m",
  width: "m",
  depth: "m",
  mass: "kg",
};

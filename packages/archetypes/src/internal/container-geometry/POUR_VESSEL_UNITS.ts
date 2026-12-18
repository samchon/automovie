import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypePourVessel } from "../../models/props/container/AutoMovieArchetypePourVessel";

/** Each serving-vessel dimension's unit. */
export const POUR_VESSEL_UNITS: Readonly<
  Record<AutoMovieArchetypePourVessel.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  mass: "kg",
};

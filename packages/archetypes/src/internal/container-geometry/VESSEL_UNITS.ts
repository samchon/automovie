import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";

export const VESSEL_UNITS: Readonly<
  Record<AutoMovieArchetypeVessel.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  height: "m",
  mass: "kg",
};

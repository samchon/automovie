import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHeavyBag } from "../../../../templates/gym/AutoMovieArchetypeHeavyBag";

/** Each heavy bag dimension's unit. */
export const HEAVY_BAG_UNITS: Readonly<
  Record<AutoMovieArchetypeHeavyBag.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  mass: "kg",
  chain: "m",
  chainDiameter: "m",
  chainMass: "kg",
  swingTravel: "degrees",
  twistTravel: "degrees",
};

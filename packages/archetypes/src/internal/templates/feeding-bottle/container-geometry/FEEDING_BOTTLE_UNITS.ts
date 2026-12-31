import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFeedingBottle } from "../../../../templates/props/AutoMovieArchetypeFeedingBottle";

/** Each feeding-bottle dimension's unit. */
export const FEEDING_BOTTLE_UNITS: Readonly<
  Record<AutoMovieArchetypeFeedingBottle.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  teatLength: "m",
  teatDiameter: "m",
  teatMass: "kg",
  milkMass: "kg",
  mass: "kg",
};

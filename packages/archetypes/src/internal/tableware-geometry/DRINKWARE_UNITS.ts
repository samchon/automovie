import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const DRINKWARE_UNITS: Readonly<
  Record<AutoMovieArchetypeDrinkware.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  handleDiameter: "m",
  handleOpening: "m",
  handleLoop: "m",
  stemLength: "m",
  stemDiameter: "m",
  baseDiameter: "m",
  neckDiameter: "m",
  neckHeight: "m",
  wall: "m",
  fullContents: "kg",
  mass: "kg",
  fill: "",
};

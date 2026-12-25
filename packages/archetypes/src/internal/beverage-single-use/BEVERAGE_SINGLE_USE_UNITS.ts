import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBeverageSingleUse } from "../../models/props/container/AutoMovieArchetypeBeverageSingleUse";

/** Units of the takeaway cup and beverage can measurements. */
export const BEVERAGE_SINGLE_USE_UNITS: Readonly<
  Record<AutoMovieArchetypeBeverageSingleUse.Dimension, AutoMovieModelUnit>
> = {
  rimDiameter: "m",
  upperDiameter: "m",
  lowerDiameter: "m",
  baseDiameter: "m",
  height: "m",
  wallThickness: "m",
  sleeveBase: "m",
  sleeveHeight: "m",
  sleeveThickness: "m",
  lidHeight: "m",
  sipDiameter: "m",
  strawLength: "m",
  strawDiameter: "m",
  strawWall: "m",
  diameter: "m",
  neckDiameter: "m",
  shoulderHeight: "m",
  recessDepth: "m",
  tabLength: "m",
  tabWidth: "m",
  tabThickness: "m",
  mass: "kg",
};

import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMakeupItem } from "../../models/props/household/AutoMovieArchetypeMakeupItem";

/** Units of the makeup item measurements. */
export const MAKEUP_ITEM_UNITS: Readonly<
  Record<AutoMovieArchetypeMakeupItem.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  thickness: "m",
  handleLength: "m",
  handleDiameter: "m",
  ferruleLength: "m",
  ferruleDiameter: "m",
  bristleLength: "m",
  bristleDiameter: "m",
  tubeLength: "m",
  tubeDiameter: "m",
  wallThickness: "m",
  capLength: "m",
  capDiameter: "m",
  stemLength: "m",
  stemDiameter: "m",
  brushLength: "m",
  brushDiameter: "m",
  buttDiameter: "m",
  bristleBelly: "m",
  bristleTip: "m",
  neckLength: "m",
  skirtDepth: "m",
  mass: "kg",
};

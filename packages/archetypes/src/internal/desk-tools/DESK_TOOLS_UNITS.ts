import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";

/** The unit of every desk tool measurement. */
export const DESK_TOOLS_UNITS: Readonly<
  Record<AutoMovieArchetypeDeskTools.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  depth: "m",
  baseHeight: "m",
  armHeight: "m",
  throatHeight: "m",
  faceWidth: "m",
  faceDepth: "m",
  handleHeight: "m",
  handleDiameter: "m",
  trayHeight: "m",
  padThickness: "m",
  lidHeight: "m",
  inset: "m",
  coverThickness: "m",
  spineHeight: "m",
  tabWidth: "m",
  tabLength: "m",
  mass: "kg",
};

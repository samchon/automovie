import type { AutoMovieModelUnit } from "@automovie/interface";

import type { StationeryDrawDimension } from "./StationeryDrawDimension";

/** Units shared by each kind's bands and catalogue measurements. */
export const STATIONERY_DRAW_UNITS: Readonly<
  Record<StationeryDrawDimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  thickness: "m",
  mass: "kg",
  leaf: "m",
  cover: "m",
  pointLength: "m",
  tipDiameter: "m",
  pinch: "m",
  clickLength: "m",
  clickDiameter: "m",
  clickTravel: "m",
  clipWidth: "m",
  clipLength: "m",
  clipRise: "m",
  clipTail: "m",
  clipKick: "m",
  clipThickness: "m",
};

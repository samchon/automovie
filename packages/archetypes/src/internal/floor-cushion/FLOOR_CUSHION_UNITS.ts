import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFloorCushion } from "../../models/furniture/AutoMovieArchetypeFloorCushion";

/** Units of the floor cushion measurements. */
export const FLOOR_CUSHION_UNITS: Readonly<
  Record<AutoMovieArchetypeFloorCushion.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  length: "m",
  thickness: "m",
  seam: "m",
  diameter: "m",
  height: "m",
  edgeRadius: "m",
  bolsterHeight: "m",
  bolsterDepth: "m",
  handleSpan: "m",
  handleReach: "m",
  handleThickness: "m",
  mass: "kg",
};

import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";

/** The unit of each size of a basketball hoop. */
export const BASKETBALL_HOOP_UNITS: Readonly<
  Record<AutoMovieArchetypeBasketballHoop.Dimension, AutoMovieModelUnit>
> = {
  bar: "m",
  board: "m",
  height: "m",
  mass: "kg",
  offset: "m",
  ring: "m",
  thickness: "m",
  width: "m",
  rimRadius: "m",
  mouthRadius: "m",
  halfSector: "degrees",
  rimEdge: "m",
  rimNear: "m",
  mouthEdge: "m",
  mouthNear: "m",
};

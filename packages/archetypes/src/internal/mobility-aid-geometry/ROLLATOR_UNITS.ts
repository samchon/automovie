import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";

/** Units of the rollator measurements. */
export const ROLLATOR_UNITS: Readonly<
  Record<AutoMovieArchetypeWalker.RollatorDimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  depth: "m",
  diameter: "m",
  wheelDiameter: "m",
  wheelWidth: "m",
  seatHeight: "m",
  seatDepth: "m",
  gripLength: "m",
  brakeTravel: "degrees",
  seatFoldTravel: "degrees",
  mass: "kg",
};

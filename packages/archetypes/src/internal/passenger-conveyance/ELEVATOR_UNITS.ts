import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../models/architecture/building/AutoMovieArchetypeElevator";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const ELEVATOR_UNITS: Readonly<
  Record<AutoMovieArchetypeElevator.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  returnDepth: "m",
  door: "m",
  height: "m",
  doorHeight: "m",
  callHeight: "m",
  mass: "kg",
};

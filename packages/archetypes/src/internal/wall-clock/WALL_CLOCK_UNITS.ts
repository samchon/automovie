import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWallClock } from "../../models/props/household/AutoMovieArchetypeWallClock";

/** Units of the measurements. */
export const WALL_CLOCK_UNITS: Readonly<
  Record<AutoMovieArchetypeWallClock.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  depth: "m",
  rim: "m",
  hourLength: "m",
  minuteLength: "m",
  secondLength: "m",
  handThickness: "m",
  dialHeight: "m",
  markLength: "m",
  markWidth: "m",
  hourWidth: "m",
  minuteWidth: "m",
  secondWidth: "m",
  handGap: "m",
  arborDiameter: "m",
  mass: "kg",
};

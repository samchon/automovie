import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTray } from "../../models/props/household/AutoMovieArchetypeTray";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const TRAY_UNITS: Readonly<
  Record<AutoMovieArchetypeTray.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  depth: "m",
  height: "m",
  mass: "kg",
  wall: "m",
  grip: "m",
  clearance: "m",
  fold: "degrees",
};

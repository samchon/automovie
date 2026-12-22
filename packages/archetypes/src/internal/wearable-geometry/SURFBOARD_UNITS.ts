import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeSurfboard } from "../../models/sport/equipment/AutoMovieArchetypeSurfboard";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const SURFBOARD_UNITS: Readonly<
  Record<AutoMovieArchetypeSurfboard.Dimension, AutoMovieModelUnit>
> = {
  length: "m",
  width: "m",
  thickness: "m",
  frontFoot: "m",
  rearFoot: "m",
  palmAhead: "m",
  palmSpacing: "m",
  proneBehind: "m",
  mass: "kg",
};

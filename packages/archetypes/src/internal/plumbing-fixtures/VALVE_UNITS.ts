import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeValve } from "../../models/architecture/structure/AutoMovieArchetypeValve";

/** Each dimension's unit, which its band and its model's figure share. */
export const VALVE_UNITS: Readonly<
  Record<AutoMovieArchetypeValve.Dimension, AutoMovieModelUnit>
> = {
  bore: "m",
  height: "m",
  wheel: "m",
  mass: "kg",
};

import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeControl } from "../../models/architecture/interior/AutoMovieArchetypeControl";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const CONTROL_UNITS: Readonly<
  Record<AutoMovieArchetypeControl.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  knob: "m",
  arm: "m",
  hub: "m",
  bore: "m",
  rise: "degrees",
  radius: "m",
  head: "m",
  proud: "m",
  turn: "degrees",
  reverse: "degrees",
  mass: "kg",
};

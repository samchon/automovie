import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeDoor } from "../../models/architecture/building/AutoMovieArchetypeDoor";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const DOOR_UNITS: Readonly<
  Record<AutoMovieArchetypeDoor.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  thickness: "m",
  hardwareHeight: "m",
  backset: "m",
  grip: "m",
  projection: "m",
  latchTurn: "degrees",
  swing: "degrees",
  force: "N",
  mass: "kg",
};

import type { AutoMovieArchetypeDoor } from "../../architecture/building/AutoMovieArchetypeDoor";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const DOOR_UNITS: Readonly<
  Record<AutoMovieArchetypeDoor.Dimension, AutoMovieArchetypeDrawSession.Unit>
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

import type { AutoMovieArchetypeElevator } from "../../architecture/building/AutoMovieArchetypeElevator";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const ELEVATOR_UNITS: Readonly<
  Record<AutoMovieArchetypeElevator.Dimension, AutoMovieArchetypeDrawSession.Unit>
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

import type { AutoMovieArchetypeWall } from "../../architecture/building/AutoMovieArchetypeWall";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const WALL_UNITS: Readonly<Record<AutoMovieArchetypeWall.Dimension, AutoMovieArchetypeDrawSession.Unit>> = {
  height: "m",
  length: "m",
  thickness: "m",
  mass: "kg",
};

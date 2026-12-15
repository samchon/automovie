import "@automovie/core";

import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";

/*
 * The recorded profiles, draw and shared post contacts for goal and net
 * producers.
 */
/**
 * The recorded dimension units, metres for lengths and kilograms for mass.
 */
export const GOAL_BUILD_UNITS: Readonly<
  Record<AutoMovieArchetypeGoal.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  width: "m",
  height: "m",
  bar: "m",
  board: "m",
  thickness: "m",
  ring: "m",
  offset: "m",
  post: "m",
  mass: "kg",
};

import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeExerciseBike } from "../../../../templates/gym/AutoMovieArchetypeExerciseBike";

/** Each exercise bike dimension's unit. */
export const EXERCISE_BIKE_UNITS: Readonly<
  Record<AutoMovieArchetypeExerciseBike.Dimension, AutoMovieModelUnit>
> = {
  saddleHeight: "m",
  handlebarHeight: "m",
  handlebarWidth: "m",
  saddleWidth: "m",
  crank: "m",
  bracket: "m",
  reach: "m",
  setback: "m",
  stance: "m",
  grip: "m",
  hand: "m",
  pedalWidth: "m",
  pedalDepth: "m",
  pedalThickness: "m",
  saddleDepth: "m",
  saddleThickness: "m",
  baseHeight: "m",
  tube: "m",
  crankRadius: "m",
  mass: "kg",
  length: "m",
  width: "m",
  flywheelDiameter: "m",
  flywheelThickness: "m",
  flywheelAhead: "m",
  flywheelRatio: "",
  flywheelMass: "kg",
  stay: "m",
  saddleRise: "m",
  saddleShift: "m",
  barRise: "m",
  barShift: "m",
  pin: "m",
};

import type { AutoMovieArchetypeWallClock } from "../../../templates/props/household/AutoMovieArchetypeWallClock";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const WALL_CLOCK_UNITS: Readonly<Record<AutoMovieArchetypeWallClock.Dimension, AutoMovieModelUnit>> = {
  diameter: "m",
  depth: "m",
  rim: "m",
  hourLength: "m",
  minuteLength: "m",
  secondLength: "m",
  handThickness: "m",
  dialHeight: "m",
  markLength: "m",
  markWidth: "m",
  hourWidth: "m",
  minuteWidth: "m",
  secondWidth: "m",
  handGap: "m",
  arborDiameter: "m",
  mass: "kg",
};

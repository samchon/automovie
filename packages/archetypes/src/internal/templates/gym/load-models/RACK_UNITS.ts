import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRack } from "../../../../templates/gym/AutoMovieArchetypeRack";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const RACK_UNITS: Readonly<
  Record<AutoMovieArchetypeRack.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  width: "m",
  post: "m",
  hook: "m",
  lip: "m",
  barDiameter: "m",
  pin: "",
  pitch: "m",
  rest: "m",
  mass: "kg",
  lowest: "m",
  highest: "m",
  hole: "m",
  front: "m",
  rear: "m",
  safetyHeight: "m",
  safetyReach: "m",
  safetyThickness: "m",
};

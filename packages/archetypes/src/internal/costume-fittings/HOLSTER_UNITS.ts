import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const HOLSTER_UNITS: Readonly<
  Record<AutoMovieArchetypeHolster.Dimension, AutoMovieModelUnit>
> = {
  ride: "m",
  depth: "m",
  length: "m",
  width: "m",
  thickness: "m",
  diameter: "m",
  slots: "",
  mass: "kg",
  wall: "m",
  exposed: "m",
  loopThickness: "m",
  loopHeight: "m",
  loopWidth: "m",
  throat: "m",
  throatLip: "m",
  flapThickness: "m",
  flapOpen: "degrees",
};

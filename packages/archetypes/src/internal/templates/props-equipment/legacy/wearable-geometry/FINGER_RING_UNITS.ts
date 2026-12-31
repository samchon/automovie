import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFingerRing } from "../../../../../templates/props/AutoMovieArchetypeFingerRing";

/** Each dimension's unit, which its band shares. */
export const FINGER_RING_UNITS: Readonly<
  Record<AutoMovieArchetypeFingerRing.Dimension, AutoMovieModelUnit>
> = {
  circumference: "m",
  wire: "m",
  mass: "kg",
};

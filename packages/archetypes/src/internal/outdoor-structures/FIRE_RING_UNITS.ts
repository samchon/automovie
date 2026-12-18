import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const FIRE_RING_UNITS: Readonly<
  Record<AutoMovieArchetypeFireRing.Dimension, AutoMovieModelUnit>
> = {
  diameter: "m",
  height: "m",
  wall: "m",
  mass: "kg",
};

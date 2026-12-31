import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeRing } from "../../../../templates/gym/AutoMovieArchetypeRing";

/** Each ring dimension's unit. */
export const RING_UNITS: Readonly<
  Record<AutoMovieArchetypeRing.Dimension, AutoMovieModelUnit>
> = {
  size: "m",
  platform: "m",
  topRope: "m",
  postDiameter: "m",
  apron: "m",
  postInset: "m",
  rope: "m",
  give: "m",
  mass: "kg",
};

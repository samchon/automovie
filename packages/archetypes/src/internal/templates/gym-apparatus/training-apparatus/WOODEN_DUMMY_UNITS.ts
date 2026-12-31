import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeWoodenDummy } from "../../../../templates/gym/AutoMovieArchetypeWoodenDummy";

/** Each wooden dummy dimension's unit. */
export const WOODEN_DUMMY_UNITS: Readonly<
  Record<AutoMovieArchetypeWoodenDummy.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  diameter: "m",
  arm: "m",
  leg: "m",
  shoulder: "m",
  upperDrop: "m",
  lowerDrop: "m",
  armRadius: "m",
  legRadius: "m",
  root: "m",
  tip: "m",
  kneeReach: "m",
  below: "m",
  mass: "kg",
  mountSpan: "m",
  mountUpper: "m",
  mountLower: "m",
  slat: "m",
  slatDepth: "m",
  post: "m",
  play: "degrees",
  give: "m",
};

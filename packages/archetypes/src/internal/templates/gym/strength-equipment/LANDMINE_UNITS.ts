import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLandmine } from "../../../../templates/gym/AutoMovieArchetypeLandmine";

/** The unit of each dimension of a landmine. */
export const LANDMINE_UNITS: Readonly<
  Record<AutoMovieArchetypeLandmine.Dimension, AutoMovieModelUnit>
> = {
  plate: "m",
  plateThickness: "m",
  pivot: "m",
  stem: "m",
  arm: "m",
  bore: "m",
  outer: "m",
  depth: "m",
  swing: "degrees",
  raise: "degrees",
  lower: "degrees",
  mass: "kg",
};

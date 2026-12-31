import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStilt } from "../../../../templates/gym/AutoMovieArchetypeStilt";

/** Each dimension's unit. */
export const STILT_UNITS: Readonly<
  Record<AutoMovieArchetypeStilt.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  length: "m",
  width: "m",
  platform: "m",
  poleDiameter: "m",
  mass: "kg",
  strapWidth: "m",
  strapRise: "m",
  strapThickness: "m",
  brace: "m",
  braceDiameter: "m",
  cuff: "m",
  cuffHeight: "m",
  cuffWall: "m",
  cuffOpening: "degrees",
};

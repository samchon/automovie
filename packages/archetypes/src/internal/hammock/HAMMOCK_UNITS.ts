import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHammock } from "../../models/props/household/AutoMovieArchetypeHammock";

/** Units of the measurements. */
export const HAMMOCK_UNITS: Readonly<
  Record<AutoMovieArchetypeHammock.Dimension, AutoMovieModelUnit>
> = {
  span: "m",
  anchorHeight: "m",
  postDiameter: "m",
  bedLength: "m",
  bedWidth: "m",
  bedThickness: "m",
  barHeight: "m",
  sag: "m",
  barDiameter: "m",
  ropeDiameter: "m",
  swing: "degrees",
  mass: "kg",
};

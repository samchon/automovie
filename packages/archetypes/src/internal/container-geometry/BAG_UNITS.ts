import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeBag } from "../../models/props/container/AutoMovieArchetypeBag";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const BAG_UNITS: Readonly<
  Record<AutoMovieArchetypeBag.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  handleDrop: "m",
  strapDrop: "m",
  strapClearance: "m",
  pullHeight: "m",
  handleDiameter: "m",
  handleLength: "m",
  handleClearance: "m",
  mass: "kg",
  load: "kg",
  grossLimit: "kg",
  wheelDiameter: "m",
  wheelWidth: "m",
  zipPullLength: "m",
};

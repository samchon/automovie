import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLiddedCase } from "../../../../templates/props/AutoMovieArchetypeLiddedCase";

/** Each lidded case dimension's unit, which its band shares. */
export const LIDDED_CASE_UNITS: Readonly<
  Record<AutoMovieArchetypeLiddedCase.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  wall: "m",
  mass: "kg",
};

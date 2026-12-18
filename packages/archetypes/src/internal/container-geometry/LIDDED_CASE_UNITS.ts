import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLiddedCase } from "../../models/props/container/AutoMovieArchetypeLiddedCase";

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

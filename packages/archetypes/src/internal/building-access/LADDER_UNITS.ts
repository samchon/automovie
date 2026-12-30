import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";

/**
 * A count for `rungs`, metres for rung lengths, and kilograms per rung for
 * `mass`.
 */
export const LADDER_UNITS: Readonly<
  Record<AutoMovieArchetypeLadder.Dimension, AutoMovieModelUnit>
> = {
  rungs: "",
  lean: "",
  spacing: "m",
  width: "m",
  rungDiameter: "m",
  mass: "kg",
};

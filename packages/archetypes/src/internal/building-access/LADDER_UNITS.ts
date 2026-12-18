import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeLadder } from "../../models/architecture/structure/AutoMovieArchetypeLadder";

/**
 * A count for `rungs`, metres for rung lengths, degrees for `pitch`, and
 * kilograms per rung for `mass`.
 */
export const LADDER_UNITS: Readonly<
  Record<AutoMovieArchetypeLadder.Dimension, AutoMovieModelUnit>
> = {
  rungs: "",
  spacing: "m",
  width: "m",
  rungDiameter: "m",
  pitch: "degrees",
  mass: "kg",
};

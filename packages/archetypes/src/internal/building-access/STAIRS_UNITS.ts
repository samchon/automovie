import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStairs } from "../../models/architecture/building/AutoMovieArchetypeStairs";

/**
 * Metres for flight and rail lengths, a count for `steps`, kilograms per riser
 * for `mass`.
 */
export const STAIRS_UNITS: Readonly<
  Record<AutoMovieArchetypeStairs.Dimension, AutoMovieModelUnit>
> = {
  steps: "",
  riser: "m",
  tread: "m",
  width: "m",
  railHeight: "m",
  railDiameter: "m",
  slant: "m",
  landing: "m",
  mass: "kg",
};

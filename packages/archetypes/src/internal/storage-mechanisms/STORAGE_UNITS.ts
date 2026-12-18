import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";

/** Metres for extents and drawer travel, degrees for a door's swing. */
export const STORAGE_UNITS: Readonly<
  Record<AutoMovieArchetypeStorage.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  depth: "m",
  pullHeight: "m",
  swing: "degrees",
  travel: "m",
  legs: "m",
  mass: "kg",
};

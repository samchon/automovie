import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHandcuffs } from "../../props/equipment/AutoMovieArchetypeHandcuffs";

/** Each dimension's unit, which its band and any model's figure share. */
export const HANDCUFFS_UNITS: Readonly<
  Record<AutoMovieArchetypeHandcuffs.Dimension, AutoMovieModelUnit>
> = {
  perimeter: "m",
  chain: "m",
  length: "m",
  mass: "kg",
};

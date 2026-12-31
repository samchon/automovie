import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeHandcuffs } from "../../../../../templates/props/AutoMovieArchetypeHandcuffs";

/** Each dimension's unit, which its band and any model's figure share. */
export const HANDCUFFS_UNITS: Readonly<
  Record<AutoMovieArchetypeHandcuffs.Dimension, AutoMovieModelUnit>
> = {
  perimeter: "m",
  chain: "m",
  length: "m",
  mass: "kg",
  maximumLength: "m",
  strand: "m",
  link: "m",
  boxLength: "m",
  boxWidth: "m",
  boxHeight: "m",
  slotDepth: "m",
  play: "m",
  opening: "degrees",
  tightening: "degrees",
};

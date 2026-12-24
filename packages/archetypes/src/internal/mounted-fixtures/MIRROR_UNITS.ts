import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeMirror } from "../../models/architecture/interior/AutoMovieArchetypeMirror";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const MIRROR_UNITS: Readonly<
  Record<AutoMovieArchetypeMirror.Dimension, AutoMovieModelUnit>
> = {
  width: "m",
  height: "m",
  bottom: "m",
  frame: "m",
  offset: "m",
  depth: "m",
  panel: "m",
  foot: "m",
  post: "m",
  pivot: "m",
  tilt: "degrees",
  glass: "m",
  mass: "kg",
};

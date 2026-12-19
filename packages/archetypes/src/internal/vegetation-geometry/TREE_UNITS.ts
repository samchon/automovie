import type { AutoMovieModelUnit } from "@automovie/interface";

import type { AutoMovieArchetypeTree } from "../../models/nature/AutoMovieArchetypeTree";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const TREE_UNITS: Readonly<
  Record<AutoMovieArchetypeTree.Dimension, AutoMovieModelUnit>
> = {
  height: "m",
  dbh: "m",
  crownBase: "",
  moisture: "",
  branches: "",
  branchHeight: "m",
  branchGap: "m",
  branchDiameter: "m",
  branchLength: "m",
};

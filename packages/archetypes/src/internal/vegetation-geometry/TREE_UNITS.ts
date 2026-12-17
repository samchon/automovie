import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeTree } from "../../nature/AutoMovieArchetypeTree";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const TREE_UNITS: Readonly<
  Record<AutoMovieArchetypeTree.Dimension, AutoMovieArchetypeDrawSession.Unit>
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

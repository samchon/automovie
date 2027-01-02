import type { AutoMovieArchetypeTree } from "../../../templates/nature/AutoMovieArchetypeTree";
import type { AutoMovieModelUnit } from "@automovie/interface";

export const TREE_UNITS: Readonly<Record<AutoMovieArchetypeTree.Dimension, AutoMovieModelUnit>> = {
  height: "m", dbh: "m", crownBase: "", moisture: "", branchHeight: "m", branchGap: "m",
  branchDiameter: "m", branchLength: "m", branches: "", dryMass: "kg", dryStem: "kg",
};

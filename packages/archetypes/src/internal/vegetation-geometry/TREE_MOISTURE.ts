import type { IAutoMovieModelSource } from "@automovie/interface";

/**
 * Green white oak's moisture content, read in the Wood Handbook.
 */
export const TREE_MOISTURE: IAutoMovieModelSource = {
  type: "web",
  title: "Wood Handbook, FPL-GTR-190 (2010), Table 4-1, average moisture content of green wood",
  address: "https://research.fs.usda.gov/download/treesearch/37428.pdf",
  reads: "oak, white, heartwood 64 %, sapwood 78 %; p. 4-2",
};

import type {
  IAutoMovieInstanceSetLayoutGrid,
  IAutoMovieInstanceSetLayoutLattice,
} from "@automovie/interface";

/*
 * A grid or lattice layout, the two kinds bounded by their hull slots.
 */
export type IGridLayout =
  | IAutoMovieInstanceSetLayoutGrid
  | IAutoMovieInstanceSetLayoutLattice;

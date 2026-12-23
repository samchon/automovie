import type { IAutoMovieTransform } from "@automovie/interface";

/** The parts of one node matrix, and whether they give it back. */
export interface ISplitNodeMatrix {
  transform: IAutoMovieTransform;
  /** Whether the parts rebuild every element of the matrix. */
  exact: boolean;
}

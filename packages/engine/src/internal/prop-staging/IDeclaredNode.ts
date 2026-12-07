import { IAutoMovieNode } from "@automovie/interface";

/**
 * An articulation node with the index it was first declared at.
 */
export interface IDeclaredNode {
  /**
   * The first declaration of the node id.
   */
  node: IAutoMovieNode;

  /**
   * Its index in `articulation.nodes`, for duplicate and cycle reports.
   */
  index: number;
}

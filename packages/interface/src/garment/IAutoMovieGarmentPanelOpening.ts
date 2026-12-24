import type { IAutoMovieGarmentEdge } from "./IAutoMovieGarmentEdge";

/** An opening inside a panel, such as the mouth of a pocket or a buttonhole. */
export interface IAutoMovieGarmentPanelOpening {
  /** @minLength 1 */
  readonly id: string;

  /**
   * The two lips in the order in which they go round the hole, each with its cloth to the
   * left and each from the end of the other.
   */
  readonly lips: readonly [IAutoMovieGarmentEdge, IAutoMovieGarmentEdge];
}

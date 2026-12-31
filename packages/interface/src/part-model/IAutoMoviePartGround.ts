import type { IAutoMoviePartAnchor } from "./IAutoMoviePartAnchor";

/**
 * Translate the assembled rest frame once before mounting the occurrence.
 *
 * Move all solids, sites and joint roots together. Relative frames stay fixed.
 */
export interface IAutoMoviePartGround {
  /**
   * Set the lowest support point to Y = 0 metres. True selects all solids.
   * A list selects paths, including all copies of a repeated use. An empty
   * list reports missing support. False or omission keeps the height.
   */
  readonly stands?: boolean | readonly string[];

  /** Centre this placed anchor over X = Z = 0. Omit to keep both coordinates. */
  readonly origin?: IAutoMoviePartAnchor;
}

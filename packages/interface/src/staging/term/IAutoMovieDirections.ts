import type { IAutoMovieDirection } from "./IAutoMovieDirection";

/**
 * What becomes of the six directions between a frame `a` and a frame `b`.
 *
 * The place and the attitude are those of `b` seen from `a`. Turns are the
 * components of one rotation vector in the axes of `a`, so they do not depend
 * on an order of turning. An absent direction is held at 0. A held turn beyond
 * half a turn has no single meaning, so what states it is left out, with a finding.
 */
export interface IAutoMovieDirections {
  /** Along `+X` of `a`, metres. */
  readonly x?: IAutoMovieDirection;

  /** Along `+Y` of `a`, metres. */
  readonly y?: IAutoMovieDirection;

  /** Along `+Z` of `a`, metres. */
  readonly z?: IAutoMovieDirection;

  /** About `+X` of `a`, degrees. */
  readonly turnX?: IAutoMovieDirection;

  /** About `+Y` of `a`, degrees. */
  readonly turnY?: IAutoMovieDirection;

  /** About `+Z` of `a`, degrees. */
  readonly turnZ?: IAutoMovieDirection;
}

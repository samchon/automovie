import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * An attachment to another item or one of its anchors, with an optional
 * offset.
 */
export interface IAutoMovieEnvironmentItemAnchorPlacement {
  /**
   * Discriminant of the anchor placement; may be omitted, in which case the
   * present `anchor` identifies it.
   */
  type?: "anchor";

  /** Environment-relative item key or `item/anchor` path. */
  anchor: string;

  /** Translation in the anchor's frame in metres, defaulting to zero. */
  offset?: IAutoMovieVector3;

  /** Never present: an anchor placement states no absolute x. */
  x?: never;

  /** Never present: an anchor placement states no absolute y. */
  y?: never;

  /** Never present: an anchor placement states no absolute z. */
  z?: never;
}

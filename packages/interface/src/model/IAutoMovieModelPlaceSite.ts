import type { IAutoMovieModelPlaceFrame } from "./IAutoMovieModelPlaceFrame";

/**
 * A place of a compiled model that others touch. It moves nothing of its own, so it has
 * none of what `IAutoMovieModelPlaceJoint` states of a movement.
 */
export interface IAutoMovieModelPlaceSite<
  Id extends string = string,
> extends IAutoMovieModelPlaceFrame<Id> {
  /** Only a joint has a kind of movement. */
  kind?: never;

  /** Only a joint goes. */
  travel?: never;

  /** Only a joint goes back. */
  reverse?: never;

  /** Only a joint moves parts. */
  parts?: never;

  /** Only a joint is set by another. */
  follows?: never;

  /** Only a joint rolls. */
  rollingRadius?: never;

  /** Only a joint is driven. */
  strength?: never;

  /** Only a joint carries a limb that bends. */
  beam?: never;
}

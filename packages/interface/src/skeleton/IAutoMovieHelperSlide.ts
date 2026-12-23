import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * The range a helper's origin slides through on each axis of its parent's
 * frame, metres from its rest translation. Each axis's range holds zero, the
 * rest.
 *
 * @todo Waits for the engine's one skin over joint identifiers, with
 *   correctives of any coordinate. Then that skin, or a query its generator
 *   registers, replaces this type.
 */
export interface IAutoMovieHelperSlide {
  /** The least slide on each axis, at most zero. */
  min: IAutoMovieVector3;

  /** The greatest slide on each axis, at least zero. */
  max: IAutoMovieVector3;
}

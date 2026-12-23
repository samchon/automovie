import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieStagingPaceEased } from "../term/IAutoMovieStagingPaceEased";

/**
 * How the coordinates come to a wish from where they were.
 *
 * Only the pose at the wish is solved. The way there is a formula for each
 * coordinate, which rises and falls in speed once. So nothing swings back by
 * itself: a turning point before the wish is a wish of its own.
 *
 * This form is open to change until the plans that are built on it have been
 * compared.
 */
export interface IAutoMovieStagingApproach {
  /**
   * When it begins. Absent, at the last moment at which another statement decided
   * these coordinates.
   */
  readonly from?: IAutoMovieInstantReference;

  /** How time runs along it. Absent, eased with its greatest speed half way. */
  readonly pace?: IAutoMovieStagingPaceEased;

  /**
   * How far the wanted frame is drawn to the straight line in space, from 0 for a
   * way that is straight in the coordinates to 1 for one that is straight in
   * space. Absent, 0. Any other value costs one more pose for each half that is
   * not near enough.
   */
  readonly straight?: IAutoMovieStagingNumber;

  /**
   * Coordinates that take a time of their own. Absent, all begin and end together.
   */
  readonly own?: readonly IAutoMovieStagingApproach.IOwn[];
}
export namespace IAutoMovieStagingApproach {
  /**
   * The time of one coordinate.
   *
   * When it still moves at the wish, it passes the solved value there and runs on
   * as far as its pace leads it, unless another statement takes it over.
   */
  export interface IOwn {
    /** The coordinate. */
    readonly coordinate: IAutoMovieCoordinateReference;

    /** Seconds by which it begins later than the others, negative for earlier. */
    readonly later?: IAutoMovieStagingNumber;

    /** Its own pace. Absent, that of the approach. */
    readonly pace?: IAutoMovieStagingPaceEased;
  }
}

import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
import type { IAutoMovieCoordinateReference } from "../term/IAutoMovieCoordinateReference";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieStagingPaceEased } from "../term/IAutoMovieStagingPaceEased";

/**
 * How the coordinates come to a wish from where they were.
 *
 * Only the pose at the wish is solved. The way there is a formula for each
 * coordinate, which rises and falls in speed once unless more movements are stated.
 * So nothing swings back by itself. A turning point is a wish of its own at its own
 * moment, such as one on a single coordinate.
 *
 * Several wishes at one moment may share a coordinate. The approach of the strongest
 * one that states any then holds for it.
 *
 * This form is open to change until the plans that are built on it have been
 * compared.
 */
export interface IAutoMovieStagingApproach {
  /**
   * When it begins. Absent, at the last moment at which another statement decided
   * the coordinate, which is found for each one by itself.
   */
  readonly from?: IAutoMovieInstantReference;

  /** How time runs along it. Absent, eased with its greatest speed half way. */
  readonly pace?: IAutoMovieStagingPaceEased;

  /**
   * Share of its time by which it begins before an earlier wish on the same
   * coordinates is reached, from 0 to one half. The earlier wish is still met at its
   * second, but nothing comes to a dead stop there. With 0 it does. A coordinate that
   * turns back at the earlier wish comes to rest exactly there and does not pass it,
   * whatever is stated here. Where a relation or a hold keeps the coordinates, nothing
   * overlaps.
   *
   * Stated together with `from`, a coordinate whose earlier wish is met at `from` sets off
   * by this share before it, and every other one at `from`. Absent, 0.2 without a `from`,
   * which is a choice and no measurement, and 0 with one.
   */
  readonly overlap?: IAutoMovieStagingNumber;

  /**
   * How far the wanted frame is drawn to the straight line in space, from 0 for a
   * way that is straight in the coordinates to 1 for one that is straight in
   * space. Absent, 0. Any other value costs further poses on the way, as many as the
   * tolerance of distance asks for.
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

    /**
     * The moment from which `later` counts, such as the wish itself for a start that
     * is known as seconds before a touch. Absent, the begin of the approach.
     */
    readonly from?: IAutoMovieInstantReference;

    /** Seconds after that moment at which it begins, negative for before. Absent, 0. */
    readonly later?: IAutoMovieStagingNumber;

    /**
     * Its own pace. Absent, that of the approach. Its `passes` states how much of
     * its movement is left when the wish is met, and with it how long it lasts.
     */
    readonly pace?: IAutoMovieStagingPaceEased;

    /**
     * Further movements of this coordinate on the same way. They are added to its
     * main movement, which takes what they leave, so the wish is met all the same.
     * They may add up to nothing, as for one that goes out and comes back. Absent,
     * there is only the main movement.
     */
    readonly beside?: readonly IMovement[];
  }

  /** One more rise and fall of the speed of a coordinate. */
  export interface IMovement {
    /** When it begins. */
    readonly from: IAutoMovieInstantReference;

    /** When it is over. */
    readonly to: IAutoMovieInstantReference;

    /** By how much it changes the coordinate, degrees or metres. */
    readonly change: IAutoMovieStagingNumber;

    /** How time runs along it. Absent, eased with its greatest speed half way. */
    readonly pace?: IAutoMovieStagingPaceEased;
  }
}

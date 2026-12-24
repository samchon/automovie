import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieGarmentWearer } from "../human/skin/IAutoMovieGarmentWearer";
import type { IAutoMovieGarmentFabric } from "./IAutoMovieGarmentFabric";

/**
 * What a cut garment is worn on, in metres with `+Y` up. The pieces stand about
 * the wearer as its first pair of joints faces, or with the front along `+Z` and the
 * left along `+X` for a stand without a pair. A piece goes round a part that the wearer states
 * in `rings`.
 */
export interface IAutoMovieGarmentSupport {
  /** The body or stand that bears the cloth, without moving. */
  readonly wearer: IAutoMovieGarmentWearer;

  /** Where the origin of the pieces' placements stands on the wearer. */
  readonly at: IAutoMovieVector3;

  /** The cloth, as dense as the cut states. */
  readonly fabric: IAutoMovieGarmentFabric;

  /**
   * Smallest distance from the skin to the middle of the cloth. At least half
   * the cloth's thickness.
   */
  readonly clearance: number;

  /**
   * Largest admitted extension per metre of flat cloth in any direction.
   *
   * @minimum 0
   */
  readonly stretch: number;

  /**
   * Ids of the cut's closures that are shut. An empty list wears it open.
   * Required for a cut with closures.
   */
  readonly fastened?: readonly string[];

  /** Gravity in which it comes to rest, metres per second squared. Absent: standard gravity, downward. */
  readonly gravity?: IAutoMovieVector3;
}

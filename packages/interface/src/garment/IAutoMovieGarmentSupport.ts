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
   * Smallest distance in metres from the skin to the middle of the cloth.
   * At least half the fabric's thickness. Each face must also keep at least
   * half its own thickness from the skin, including any additional plies.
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

  /** Gravity in which it hangs, metres per second squared. Absent: standard gravity, downward. */
  readonly gravity?: IAutoMovieVector3;

  /**
   * Seconds that the cloth moves at most until it is worn. It ends sooner when nothing moves any more, and what still
   * moves then is told as a warning. Without a time it is worn as it comes to rest.
   */
  readonly moves?: {
    /**
     * While stitches draw open seams together. Absent: until they are shut and the cloth rests.
     *
     * @exclusiveMinimum 0
     */
    readonly stitches?: number;

    /**
     * While folds and hems fall under the weight. Absent: until they rest.
     *
     * @exclusiveMinimum 0
     */
    readonly weight?: number;
  };
}

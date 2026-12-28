import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/**
 * They may touch and do not enter each other beyond `depth`.
 *
 * What the touch does to their motion follows from masses and materials, except
 * where a member states it otherwise.
 *
 * It never makes a movement take another way: one that is known to be stopped is
 * stopped. Only a pair that is to stay `clear` is gone around.
 *
 * It counts for two bodies that a relation joins as well. Their depth is then judged
 * and reported like that of any other pair.
 */
export interface IAutoMovieStagingMeetingSolid {
  /** The variant. */
  readonly type: "solid";

  /**
   * Metres by which the surfaces may overlap, for example where they yield.
   * Absent, the tolerance of distance.
   *
   * @minimum 0
   */
  readonly depth?: IAutoMovieStagingNumber;

  /**
   * Share of the closing speed with which they part, from 0 for no rebound to 1
   * for the whole. Absent, the one of their materials.
   *
   * @minimum 0
   */
  readonly rebound?: IAutoMovieStagingNumber;

  /**
   * Coefficient of friction. Absent, the one of their materials.
   *
   * @minimum 0
   */
  readonly friction?: IAutoMovieStagingNumber;

  /**
   * Whose motion the touch changes. The other one goes on as if nothing had met
   * it. Absent, that of both.
   */
  readonly moves?: "a" | "b" | "none";
}

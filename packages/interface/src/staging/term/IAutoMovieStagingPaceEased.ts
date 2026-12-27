import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";

/**
 * One rise and one fall of the speed.
 *
 * It is a movement from rest to rest in three cubic pieces. The acceleration is
 * linear in each, has no jump, and is 0 at both ends like the speed. With the
 * greatest speed half way that speed is 1.83 times the mean one, and the way
 * differs from the one with the least change of acceleration by at most 0.4
 * hundredths of its length.
 *
 * What is to be met with speed is met before the movement is over, and the rest of
 * it lies behind. So it never swings back, and nothing brakes to a stop where it
 * meets something. In a time that is so long that it would have to go back first it
 * cannot have the stated speed. The greatest one that it can have is then played, and
 * what is missing is reported with the longest time that would give it, which is less
 * than three times the way over the speed.
 *
 * A speed that is there at the begin runs out beside it over the same time.
 *
 * This form is open to change until it has been seen on bodies.
 */
export interface IAutoMovieStagingPaceEased {
  /** The variant. */
  readonly type: "eased";

  /**
   * Share of the whole movement at which it is fastest, from one third to two
   * thirds. Absent, one half.
   */
  readonly peak?: IAutoMovieStagingNumber;

  /**
   * Share of the whole movement at which its end is met, above 0 and at most 1.
   * With 1 it rests there. Absent, 1 where no speed is stated, else the share that
   * gives the stated speed in the stated time.
   *
   * Speed, time and share fix each other. A stated share and a stated speed give
   * the time, when nothing else states it. Where all three are stated, time and share
   * hold, and the report tells by how much the speed is missed, unless the way is left
   * to a turning point. Keys that carry something whose speed another statement states
   * at one of them pass that key with the speed, and their share holds at every other one.
   */
  readonly passes?: IAutoMovieStagingNumber;
}

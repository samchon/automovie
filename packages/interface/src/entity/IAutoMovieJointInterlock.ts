import type { IAutoMovieJointLimitRange } from "./IAutoMovieJointLimitRange";

/**
 * A condition another joint of the same rig puts on this joint's movement: it
 * stays at rest unless the other joint's value lies in a range.
 *
 * A coupling sets a value from a leader; an interlock only permits or forbids
 * movement, which no coupling can state. A door's hinge is interlocked by its
 * bolt (free only while the bolt is retracted), the bolt being coupled to the
 * key cylinder; a drawer by its lock; a pistol's slide by its slide stop; a
 * trigger by its safety catch. Forward kinematics refuses a pose that moves an
 * interlocked joint off its rest (value 0) while the other joint lies outside
 * the range; a law that drives the joint reads the same condition to refuse or
 * sequence the unlock first.
 */
export interface IAutoMovieJointInterlock {
  /** The link whose one-degree-of-freedom joint holds this one. */
  by: string;

  /**
   * The values of `by`'s joint, in its unit, at which this joint may move;
   * outside them it stays at rest.
   */
  free: IAutoMovieJointLimitRange;
}

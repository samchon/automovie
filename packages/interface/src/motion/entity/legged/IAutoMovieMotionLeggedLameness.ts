import type { AutoMovieQuadrupedLimb } from "./AutoMovieQuadrupedLimb";

/**
 * The limp of an animal sparing one limb at the walk or trot.
 *
 * The body end over the lame limb drops less in that limb's stance than in the
 * opposite one's: the head for a fore, the pelvis for a hind. The withers move
 * against the pelvis. The footfalls keep their timing.
 *
 * @todo Waits for the engine to play a periodic schedule of contacts for any
 *   number of ends. Then that schedule replaces this gait.
 */
export interface IAutoMovieMotionLeggedLameness {
  /** The spared limb. */
  readonly limb: AutoMovieQuadrupedLimb;

  /**
   * Metres by which the head's lowest points in the two fore stances differ.
   *
   * For a lame hind it is the compensating nod that looks like lameness of the
   * fore on the same side.
   *
   * @minimum 0
   */
  readonly head: number;

  /**
   * Metres by which the pelvis's lowest points in the two hind stances differ.
   *
   * @minimum 0
   */
  readonly pelvis: number;

  /** Metres the withers' asymmetry changes with each metre of the pelvis's. */
  readonly withers: number;
}

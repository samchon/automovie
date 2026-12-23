/**
 * A tree climbed along its branches to one of them, or back to the ground.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseClimbBranches {
  /** The variant's tag. */
  type: "branches";

  /** The tree's prop subject. */
  tree: string;

  /** The branch reached, an index from 0 at the lowest, or the ground. */
  to: number | "ground";
}

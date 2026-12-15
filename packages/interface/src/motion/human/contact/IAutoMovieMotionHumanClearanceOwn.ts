import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";

/** A clearance subject: bones of the performer's own body. */
export interface IAutoMovieMotionHumanClearanceOwn {
  /** The variant's tag. */
  type: "own";

  /** The bones. */
  bones: readonly AutoMovieHumanoidBone[];
}

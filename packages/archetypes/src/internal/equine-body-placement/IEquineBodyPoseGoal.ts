import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import type { EquineBodyPoseLimb } from "./EquineBodyPoseLimb";

/**
 * A whole-body pose.
 */
export interface IEquineBodyPoseGoal {
  /**
   * The trunk's rigid motion.
   */
  trunk: AutoMovieArchetypeFrame.IMotion;

  /**
   * Each limb's state.
   */
  limbs: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, EquineBodyPoseLimb>>;

  /**
   * The tail's turn about the trunk's lateral axis at its dock, degrees,
   * positive raising a tail that hangs back; carried rigidly with the trunk
   * when absent.
   */
  tail?: number;
}

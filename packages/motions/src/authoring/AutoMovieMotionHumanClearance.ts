import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanClearance,
} from "@automovie/interface";

import { pendingAuthoringMember } from "./internal/pendingAuthoringMember";

/**
 * Clearance between body parts and what they must not pass through: signed
 * distances on a posture, each against the part's own collider (exact convex
 * distance, Gilbert, Johnson and Keerthi 1988), and a margin kept over a
 * window by the least change of the parts' free joints.
 */
export namespace AutoMovieMotionHumanClearance {
  /**
   * Signed distances between named parts and subjects on a posture; negative
   * inside.
   *
   * @param context The occurrence's context.
   * @param props The parts, the subjects, the posture and the second.
   * @returns One distance per part and subject.
   */
  export function query(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanClearance.IQuery,
  ): readonly IAutoMovieMotionHumanClearance.IDistance[] {
    return pendingAuthoringMember("AutoMovieMotionHumanClearance.query", "L39", [context, props]);
  }

  /**
   * Parts kept at least a margin from subjects over a window: a `clear`-stage
   * modifier moving only the parts' free joints, by the least change that
   * restores the margin (`clearance.margin`, or `clearance.partner` for a
   * performer).
   *
   * Refuses with `reach` (axis `parts`) when no pose within the joint limits
   * keeps the margin while the act's contacts hold.
   *
   * @param context The occurrence's context.
   * @param props The phases, the parts, the subjects, the margin and the window.
   * @returns The part.
   */
  export function keep<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanClearance.IKeep<Instant>,
  ): IAutoMovieMotionHumanAuthoring.IPart {
    return pendingAuthoringMember("AutoMovieMotionHumanClearance.keep", "L39", [context, props]);
  }
}

import type { IAutoMovieMotionHumanMeeting } from "../human/templates/interaction/IAutoMovieMotionHumanMeeting";

/**
 * Where one role makes a contact that several performers make together.
 *
 * Every role of a meeting reads one place, whichever is planned first. The
 * frame's +Y leaves the role's contacting surface, and its +Z runs along the
 * fingers of a hand.
 *
 * @todo Waits for the engine to aim at a site on any link or at a point of any
 *   surface. Then that frame replaces this target.
 */
export interface IAutoMovieMotionFrameTargetMeeting {
  /** The variant. */
  type: "meeting";

  /** The kind of contact and who plays each role, the same for every role. */
  meeting: IAutoMovieMotionHumanMeeting.IShare;

  /** The role whose contact this is, one of the meeting's. */
  role: string;

  /**
   * Which of the role's contacts: the one made with the partner, or the elbow
   * planted beneath it in a meeting that states `elbows`. `partner` when absent.
   */
  contact?: "partner" | "elbow";
}

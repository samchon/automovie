import type { IAutoMovieMotionHumanHitTrack } from "./human/templates/interaction/IAutoMovieMotionHumanHitTrack";

/** A physical hit on a subject, optionally restricted to one striker. */
export interface IAutoMovieMotionHitCue extends Readonly<IAutoMovieMotionHumanHitTrack.IHit> {
  readonly type: "hit";
  /** Signed film seconds after the selected occurrence. Omission means no offset. */
  readonly offset?: number;
}

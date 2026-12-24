import type { IAutoMovieMotionHumanHitTrack } from "./human/templates/interaction/IAutoMovieMotionHumanHitTrack";

/**
 * A physical hit on a subject, optionally restricted to one striker.
 *
 * @todo Waits for the engine to publish, for the identifier of any entity, one
 *   compiled motion of joint tracks, contacts, attachments and events. Then
 *   that one record replaces this type.
 */
export interface IAutoMovieMotionHitCue extends Readonly<IAutoMovieMotionHumanHitTrack.IHit> {
  readonly type: "hit";
  /** Signed film seconds after the selected occurrence. Omission means no offset. */
  readonly offset?: number;
}

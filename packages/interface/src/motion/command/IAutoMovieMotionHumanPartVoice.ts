import type { IAutoMovieMotionHumanHand } from "../human/hand/IAutoMovieMotionHumanHand";

/**
 * Play a passage on the instrument's declared sites.
 *
 * The compiler resolves pitches against the tuning and selects playable
 * assignments across each chord. Stopping and sounding a fretted note share
 * one string. An open string needs no stopping contact. Refuse an unplayable
 * note at its original index. Publish `press1` at the first key depression
 * or sounding contact, independently of an earlier stopping contact.
 *
 * @template Instant The instants of the enclosing action.
 */
export interface IAutoMovieMotionHumanPartVoice<Instant extends string = string> {
  /** Selects instrument fingering and contact scheduling. */
  readonly type: "voice";

  /** Notes, tuning, timing and any authored fingering constraints. */
  readonly props: Omit<IAutoMovieMotionHumanHand.IVoice<Instant>, "phases">;
}

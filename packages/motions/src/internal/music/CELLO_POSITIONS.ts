import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/**
 * Where the fingers of the left hand stop a cello's string, in semitones above the
 * open string. A finger that the position does not use has no entry.
 */
export const CELLO_POSITIONS = {
  /** Next to the scroll, a whole tone above the open string. */
  first: { indexTip: 2, middleTip: 3, ringTip: 4, littleTip: 5 },

  /** The hand at the heel of the neck. */
  fourth: { indexTip: 7, middleTip: 8, ringTip: 9, littleTip: 10 },

  /** The thumb lies across the string at the octave. */
  thumb: { thumbPad: 12, indexTip: 14, middleTip: 16, ringTip: 17 },
} as const satisfies Readonly<
  Record<string, Partial<Record<IAutoMovieMotionHumanHand.DigitSurface, number>>>
>;

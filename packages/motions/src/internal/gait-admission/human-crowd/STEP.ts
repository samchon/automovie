/**
 * Seconds between two samples of a steered trajectory, and between two checks of
 * a manoeuvre's spacing: the 24 frames a second the motion's checks are read
 * at (provisional: no film's own rate is known to the laws).
 */
export const STEP: number = 1 / 24;

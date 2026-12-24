/**
 * Seconds between two readings of a target that is to be met: one picture of a film. Between two
 * readings the gap is taken to fall evenly, so a target that gains 5 m/s in a second is met within
 * about a millisecond.
 */
export const MEETING_STEP: number = 1 / 24;

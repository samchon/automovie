/**
 * How far a joint may stand past its range: 0.001 rad for a turn, and the same number of metres
 * for a slide.
 */
export const PAST_RANGE = { deg: (0.001 * 180) / Math.PI, m: 0.001 } as const;

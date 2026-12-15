/**
 * The most mean turn one stored segment of a shuffle's heading carries,
 * degrees. A stored rotation segment holds less than half a turn (its relative
 * rotation vector), and a minimum-jerk share peaks at 15/8 of its mean rate, so
 * a segment of at most 90 degrees of mean turn stays under 169 degrees.
 */
export const HUMAN_SHUFFLE_SEGMENT_TURN: number = 90;

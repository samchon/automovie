/**
 * The fastest a hand moves in a daily reach, metres a second: the returning
 * phase's peak hand velocity of drinking from a glass, 560 ± 79.1 mm/s over
 * 20 controls (Alt Murphy, Sunnerhagen, Johnels and Willén 2006, J NeuroEng
 * Rehabil 3:18, table 2, the faster of its reaching and returning phases), at
 * its mean plus three standard deviations. A span fixed from outside (a
 * weight, a meeting, a cue) cannot stretch for a detour, so there the trajectory
 * may move as fast as this or the law's own pace, whichever is larger.
 */
export const ENVELOPE: number = 0.56 + 3 * 0.0791;

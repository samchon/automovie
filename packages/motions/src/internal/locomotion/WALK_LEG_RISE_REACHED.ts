/*
 * The heel rise's bracketing resolutions shared with its callers.
 */

/**
 * The width, degrees, to which the least standable pitch of an unreachable
 * asked one is bisected: a millionth of a degree turns a point of a 0.3 m
 * foot by 5 nm, under the micrometre a pose is read to, and ⌈log₂(75 / 1e-6)⌉
 * = 27 halvings reach it from the widest bracket.
 */
export const WALK_LEG_RISE_REACHED: number = 1e-6;

/*
 * Plan chest-relative stops and optional pursuit on the common stepping path.
 */

/**
 * Lateral clearance a walker keeps from a person it passes, metres: the
 * lateral half axis of the elliptical personal space walkers keep while
 * circumventing a person, 0.48 m on average (Gerin-Lajoie, Richards and
 * McFadyen 2005, Motor Control 9:242; 2006, Gait Posture 24:364), to which
 * the plan adds half the walker's chest breadth.
 */
export const WALK_APPROACH_CLEARANCE: number = 0.5;

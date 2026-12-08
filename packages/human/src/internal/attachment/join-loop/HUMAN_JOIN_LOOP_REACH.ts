/**
 * How far past the loop's half extents on the host's chart a ray is walked for its crossing, as a share: a loop inside its own box
 * lies within `sqrt(2)` of its centre, and the host's skin is read where the part's stands off it by the gap, so twice the box is
 * walked and a ray that has not crossed by then is refused.
 */
export const HUMAN_JOIN_LOOP_REACH: number = 2;

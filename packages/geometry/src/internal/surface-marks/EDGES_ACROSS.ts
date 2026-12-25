/**
 * Edges of a surface across the least width of what leaves a mark on it.
 *
 * An edge of a sixth of the width leaves a round outline by at most `(1 - cos(asin(1 / 6))) / 2` of it, less than a
 * hundredth.
 */
export const EDGES_ACROSS: number = 6;

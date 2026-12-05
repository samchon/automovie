/**
 * A squared length or a length below which a segment or a scatter is
 * degenerate, square metres or metres: 1e-12, the square of a micrometre, so
 * only endpoints that coincide within a micrometre take the degenerate branch
 * (the EPSILON of Ericson 2005, 5.1.9).
 */
export const WALK_LEG_CAPSULES_DEGENERATE: number = 1e-12;

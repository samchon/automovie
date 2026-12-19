/*
 * A plane normal this short or shorter has no direction, as `Face.convexity` of
 * build123d `fce780c` (`src/build123d/topology/two_d.py`, Apache-2.0) skips a
 * normal shorter than `1e-12`.
 */
export const PLANE_NORMAL_EPSILON: number = 1e-12;

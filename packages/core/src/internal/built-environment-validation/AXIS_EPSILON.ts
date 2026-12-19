/*
 * A travel axis this short or shorter has no direction, as `_dihedral_convexity`
 * of build123d `fce780c` (`src/build123d/topology/one_d.py`, Apache-2.0) skips
 * a tangent shorter than `1e-12` before normalizing it.
 */
export const AXIS_EPSILON: number = 1e-12;

/*
 * Linear-basis round-trip tolerance, scaled by max(1, largest basis entry), as
 * `is_rigid` of trimesh `b185452` (`trimesh/transformations.py`, MIT, Copyright
 * (c) 2023 Michael Dawson-Haggerty) takes a basis within `epsilon=1e-8` of its
 * restricted form for that form.
 */
export const MATRIX_ROUND_TRIP_EPSILON: number = 1e-8;

/*
 * Three points whose doubled area is at most this share of the square of the
 * longer side from the first lie on a line: `_circle` of build123d `fce780c`
 * (`src/build123d/topology/uv_offset.py`, Apache-2.0) takes three points with
 * `abs(twice_area) <= 1e-12 * max(one.length, other.length) ** 2` for a line.
 */
export const FACET_AREA_EPSILON: number = 1e-12;

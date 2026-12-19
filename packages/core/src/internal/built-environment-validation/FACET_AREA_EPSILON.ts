/*
 * A facet whose doubled area is this small or smaller bounds nothing, as
 * `_circle` of build123d `fce780c` (`src/build123d/topology/uv_offset.py`,
 * Apache-2.0) takes three points whose doubled area is at most `1e-12` times
 * its longer side squared for a line. Shells are in metres and the bound is not
 * scaled by a side here.
 */
export const FACET_AREA_EPSILON: number = 1e-12;

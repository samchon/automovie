/**
 * How near a section plane a point is taken to lie in it, mm: a picometre. The station's own error is this over `1 - d / R` for a
 * point `d` from the path on a turn of radius `R`, so under a nanometre wherever the search converges at all: stopped at a
 * nanometre from the plane, stations inside a turn of 48.3 mm came back 1.9e-9 to 2.6e-9 mm short at 20 mm from the path.
 */
export const HUMAN_JOIN_LOOP_ADDRESS_MM: number = 1e-12;

/*
 * Smallest horizontal share of `north` that still names a heading. Below it,
 * `north` lies within about 0.2 arcseconds of the up axis, where rounding in
 * the projection decides the heading rather than the authored vector.
 */
export const PARALLEL: number = 1e-6;

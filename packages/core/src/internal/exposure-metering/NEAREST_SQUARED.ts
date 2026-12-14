/*
 * Smallest squared distance the beauty pass divides by, in square metres: the
 * renderer's punctual falloff is `1 / max(d², 0.01)`, so a light nearer than
 * 0.1 m does not grow without bound.
 */
export const NEAREST_SQUARED: number = 0.01;

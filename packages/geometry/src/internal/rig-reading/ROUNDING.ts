/**
 * Rounding of a sum of a few products of binary64 numbers, relative to its greatest term.
 *
 * @reference Drake a09e1934 `multibody/tree/rotational_inertia.cc` lines 196-198 (BSD-3-Clause), the value.
 */
export const ROUNDING: number = 16 * Number.EPSILON;

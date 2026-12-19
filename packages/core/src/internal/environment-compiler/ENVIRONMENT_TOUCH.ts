/**
 * Greatest distance, metres, at which two places computed from stated numbers
 * are one: `Precision::Confusion` of OCCT `e9852726`
 * (`src/FoundationClasses/TKernel/Precision/Precision.hxx`, LGPL-2.1), "the
 * recommended precision value when checking coincidence of two points in real
 * space", 1e-7 of one user unit, which is a metre here. It covers rounding, as
 * `x + width` against a neighbour's `x`, and no gap that an author states.
 * Angles, sines and cosines are compared by `Precision::Angular` instead.
 */
export const ENVIRONMENT_TOUCH: number = 1e-7;

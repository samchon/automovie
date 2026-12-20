/**
 * Relative margin around a squared threshold within which the scaled norm
 * decides. It covers the products and sums of the squared norm and the
 * scaling, compensated sum, square root and rescaling in V8's three-argument
 * Math.hypot (src/builtins/math.tq, FastMathHypot).
 */
export const ROUNDING_GUARD: number = 32 * Number.EPSILON;

/**
 * The relative rounding allowed between the toe-off reach as the planner
 * measures it and as its closed form models it.
 *
 * The measured reach rounds a degree-to-radian scale, a cosine and a sine
 * (one unit in the last place each), four products and four sums, and
 * `Math.hypot` (one unit); the closed form rounds its constant, coefficients,
 * `Math.hypot`, `Math.atan2` and `Math.acos` alike. Each error is a few
 * `Number.EPSILON / 2` of the squared terms' sum, so neither departs from
 * the exact squared reach by more than about twenty of them. Sixty-four
 * `Number.EPSILON` bounds both together with room left over.
 */
export const RUN_TOE_OFF_ROUNDING: number = 64 * Number.EPSILON;

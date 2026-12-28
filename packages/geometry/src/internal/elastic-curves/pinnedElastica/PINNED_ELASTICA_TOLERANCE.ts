/**
 * The parameter's tolerance in the bracketed Newton root search.
 *
 * A parameter resolution of `1e-6` bounds the chord ratio `d / L` within `1e-6`
 * (`< 0.01 mm` on a `10 m` buckled rod, below sub-pixel camera resolution), and
 * the final quadratic Newton step refines smooth brackets further.
 */
export const PINNED_ELASTICA_TOLERANCE: number = 1e-6;

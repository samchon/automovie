/**
 * Chord-ratio target for the bracketed Newton search.
 *
 * A ratio error of 1e-6 corresponds to 0.01 mm on a 10 m arc. The inverse
 * scales its parameter resolution by a bound on the reciprocal slope.
 */
export const PINNED_ELASTICA_TOLERANCE: number = 1e-6;

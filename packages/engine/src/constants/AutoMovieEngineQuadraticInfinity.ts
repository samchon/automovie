/**
 * Endpoint magnitude the conic expansion treats as unbounded.
 *
 * Assembly writes this signed value for a null endpoint. Admission requires
 * every authored coefficient and endpoint to stay strictly below it, and
 * expansion omits only unbounded sides.
 */
export const AutoMovieEngineQuadraticInfinity: number = 1e30;

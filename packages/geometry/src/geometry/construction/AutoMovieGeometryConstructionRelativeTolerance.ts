/**
 * Relative geometric tolerance for construction admission.
 *
 * A source value derived through chained floating-point laws can land a hair
 * past an exact boundary it meets by construction: a pole knot that should be
 * 0, a knot that should equal its declared range bound, or a station that should
 * equal a parameter endpoint. Admission accepts such a value when its excess is
 * within this dimensionless fraction (`5e-3`, five parts in a thousand) of the
 * outline's own extent (its largest value magnitude or its parameter span) and
 * treats it as lying on the boundary; a larger excess is still refused.
 */
export const AutoMovieGeometryConstructionRelativeTolerance: number = 5e-3;

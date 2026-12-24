/**
 * How many times more a missed constraint weighs than an equal bending of the
 * surface, where the constraints of a fit contradict each other.
 *
 * Both are lengths, so the weight has no unit. A constraint that the others
 * allow is then missed by about a millionth of the bending beside it, which is
 * below every tolerance of a drawn surface.
 */
export const CONTRADICTION_WEIGHT: number = 1e6;

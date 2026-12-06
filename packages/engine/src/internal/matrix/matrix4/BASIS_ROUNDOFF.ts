/**
 * Rounding allowance for deciding whether two resolved axes determine a proper
 * basis.
 *
 * Covers the input normalization, cross product and dot product.
 */
export const BASIS_ROUNDOFF: number = 32 * Number.EPSILON;

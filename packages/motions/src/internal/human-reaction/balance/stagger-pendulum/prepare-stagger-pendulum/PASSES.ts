/**
 * The most passes of a weight shift's fixed point (`transfer`): at a
 * contraction under 0.3 a pass, 64 passes leave 3e-34 of the first error, so
 * the bound only guards a degenerate span.
 */
export const PASSES: number = 64;

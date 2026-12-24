/**
 * How far the end of a chain solved by itself may stay from its goal, metres:
 * the prescribed accuracy of a single chain. The solver ends within it and a
 * miss is told beyond it.
 */
export const TARGET_TOLERANCE: number = 1e-4;

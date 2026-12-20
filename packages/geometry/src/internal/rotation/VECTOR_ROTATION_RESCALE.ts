/**
 * For quaternion components bounded by one, the first cross terms are at
 * most 4 times the largest vector component. The final sum is bounded by
 * 1 + 4 + 8 times that component. Sixteen is the first power of two above it.
 */
export const VECTOR_ROTATION_RESCALE: number = 16;

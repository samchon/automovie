/*
 * Sine of the angle below which a hinge counts as parallel to the segment it
 * drives. It is the same `1e-6` the engine's other degeneracy guards use for a
 * length, asked of an angle. A hinge merely close to parallel still bends the
 * arm, weakly, so it is not refused.
 */
export const PARALLEL_SINE: number = 1e-6;

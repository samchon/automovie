/**
 * Half of one quantization step of the delivered 16-bit PCM sample depth
 * (`2^-16 = 1 / 65536 ≈ 1.5259e-5` linear full-scale amplitude).
 *
 * Early-reflection paths may be omitted only while the sum of their certified
 * peak contributions stays strictly below this bound (and below the same share
 * of the event's direct peak so later mastering gain cannot lift the sum above
 * half a step).
 */
export const ECHO_OMISSION_PEAK_BOUND: number = 1 / 65536;

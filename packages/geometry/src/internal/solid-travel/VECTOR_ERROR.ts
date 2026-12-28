import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";

/**
 * Radians by which the rotation vector of a pace is off at most. Both
 * normalizations and the Hamilton product move the four numbers by less than
 * 20 * 2^-53, the angle is twice that, and its arc tangent and length add
 * 34 * 2^-53.
 */
export const VECTOR_ERROR: number = powerOfTwo(-46);

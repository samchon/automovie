/**
 * The farthest the length of a stored unit quaternion may lie from one.
 *
 * Four components in normalized signed 8-bit storage each miss by at most 1/254,
 * so the length moves by at most 2/254, just above this bound.
 *
 * @reference `unitLengthThresholdVec4` in `lib/src/errors.dart` of the Khronos
 *   glTF-Validator at 40a561d.
 */
export const QUATERNION_LENGTH_TOLERANCE: number = 0.00769;

/**
 * How far one nonzero skin weight may miss its value through storage in single
 * precision, so that a vertex of `n` such weights may sum to within `n` steps of one.
 *
 * @reference `lib/src/data_access/validate_accessors.dart` of the Khronos
 *   glTF-Validator at 40a561d, which allows a stored float weight 2e-7.
 */
export const SKIN_WEIGHT_STEP: number = 2e-7;

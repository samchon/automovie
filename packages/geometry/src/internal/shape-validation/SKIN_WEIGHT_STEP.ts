/**
 * How far one nonzero skin weight may miss its value through storage in single
 * precision, so that a vertex of `n` such weights may sum to within `n` steps of one.
 *
 * @reference [glTF-Validator](https://github.com/KhronosGroup/glTF-Validator): stored
 *   float skin-weight tolerance of 2e-7
 */
export const SKIN_WEIGHT_STEP: number = 2e-7;

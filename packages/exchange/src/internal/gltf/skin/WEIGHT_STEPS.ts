/**
 * How far each legal weight storage may move one weight, by `componentType`.
 *
 * The 16-bit value is one step of that storage, as the 8-bit one is.
 *
 * @reference `lib/src/data_access/validate_accessors.dart` for the float bound
 *   and `unitSumThresholdStep` in `lib/src/errors.dart` for 8 bits, in the
 *   Khronos glTF-Validator at 40a561d.
 */
export const WEIGHT_STEPS: ReadonlyMap<unknown, number> = new Map<
  unknown,
  number
>([
  [5126, 2e-7],
  [5121, 1 / 255],
  [5123, 1 / 65535],
]);

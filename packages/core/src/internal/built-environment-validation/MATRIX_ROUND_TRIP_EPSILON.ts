/*
 * Linear-basis round-trip tolerance, scaled by max(1, largest basis entry). The
 * method, decomposing into translation, rotation and scale, composing again and
 * bounding the difference, is `isTrsDecomposable` of glTF-Validator `40a561d`
 * (`lib/src/utils.dart`, Apache-2.0), whose `absoluteError < 0.00005` is
 * absolute and sized for float32 matrices. A relative bound for binary64 is not
 * found yet; searched glTF-Validator, vrm-validator `lib/src/utils.dart` (the
 * same 0.00005) and trimesh `b185452` `is_rigid`, which bounds R*R^T - I, a
 * different quantity.
 */
export const MATRIX_ROUND_TRIP_EPSILON: number = 1e-8;

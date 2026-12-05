import type { IAutoMovieAffineCoefficients } from "@automovie/interface";

/**
 * Heel-ankle circumference (`heelanklecircumference`) on the foot length,
 * ANSUR II: R2 0.64 and 0.63, residual SD 9.1 and 10.1 mm (on the heel
 * breadth 0.41 and 0.39, on the ankle circumference 0.42 and 0.52).
 */
export const HUMAN_BODY_PATHS_HEEL_ANKLE_ON_FOOT_LENGTH: readonly [
  IAutoMovieAffineCoefficients,
  IAutoMovieAffineCoefficients,
] = [
  { a: 66.9, b: 0.9883 },
  { a: 70.49, b: 1.0067 },
];

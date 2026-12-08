/**
 * Each swing's interior keys as ratios of its span: towr's polynomials
 * per swing phase (`ee_polynomials_per_swing_phase_`, towr/src/parameters.cc),
 * eight here. With four, the fold's fast rise and return left the guided bent
 * link's attitude out of the closing pair's span in a quarter of the swing
 * samples of a trotting horse; with eight, in about one in fifty.
 */
export const LEGGED_POSE_SWING_KEYS: readonly number[] = [
  0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875,
];

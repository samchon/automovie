/**
 * A tail's damping ratio from a hanging hair collective's measured
 * logarithmic decrement 1.47, `zeta = Lambda / sqrt(4 pi^2 + Lambda^2)`
 * (Bechthold et al., "Laboratory-scale hair dynamics", 2018).
 */
export const LEGGED_POSE_TAIL_DAMPING: number =
  1.47 / Math.sqrt(4 * Math.PI * Math.PI + 1.47 * 1.47);

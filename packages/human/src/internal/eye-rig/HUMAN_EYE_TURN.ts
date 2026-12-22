/**
 * How far the eye turns at the full gaze channels, degrees.
 *
 * The means of 261 healthy people aged 5 to 91 by the modified limbus test. The
 * standard deviations are 8.0 down, 7.6 up, 6.8 out and 7.2 in. The means are
 * both the gaze ranges and the eye's range of motion.
 *
 * @reference W. J. Lee et al., Eye 33, 2019, 1145-1151,
 *   doi:10.1038/s41433-019-0376-4: the means and deviations.
 */
export const HUMAN_EYE_TURN = {
  /** Flexion at `eyeLookDown*`, the gaze down. */
  down: 47.1,
  /** Negated flexion at `eyeLookUp*`, the gaze up. */
  up: 27.9,
  /** Twist away from the nose, the gaze out. */
  outer: 44.2,
  /** Twist toward the nose, the gaze in. */
  inner: 44.9,
} as const;

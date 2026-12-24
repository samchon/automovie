/**
 * Thresholds of the ranked program. They compare scaled rows and hold no length
 * and no angle.
 *
 * @reference darnstrom/daqp 23adf78c95d9 `include/constants.h` and
 * `src/hierarchical.c` (MIT). `exact`, `missed` and the measure of `implied` are
 * not from there: an answer is wanted to 1e-9.
 */
export const RANKED_LIMITS = {
  /** Violation of a scaled row that lets it enter. */
  violation: 1e-6,
  /** Multiplier below which its sign means nothing. */
  sign: 1e-12,
  /** Width of a range that counts as one value. */
  width: 1e-11,
  /** Least rise of the squared distance that counts as progress. */
  progress: 1e-14,
  /** Rounds without progress that end the work. */
  still: 10,
  /** What is added to the pivot of a row that may be missed. */
  softness: 1e-6,
  /** Rounds that take this softness out of the answer. */
  exactRounds: 20,
  /** Squared step of such a round, against the squared way, that ends them. */
  exactStep: 1e-12,
  /** Part of a miss that the softness may leave. */
  exact: 1e-12,
  /** Miss or multiplier above which a row costs its rank something. */
  pressing: 1e-5,
  /** Miss of a scaled row above which its rank counts as missed. */
  missed: 1e-9,
  /** Rest of a row, against its given length, that stronger rows imply. */
  implied: 1e-10,
} as const;

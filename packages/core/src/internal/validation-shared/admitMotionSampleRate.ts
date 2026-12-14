import type { IAutoMovieViolationCollector } from "@automovie/interface";

/**
 * Admit the resolved sample rate in Hz before a validator samples its motion.
 * Report a range finding at the motion's sampleRate field for a nonpositive or
 * unbounded value, which would leave nothing or never finish to sample. The
 * caller chooses the default and handles other findings.
 * Parameter collector: The caller's mutable diagnostic collector.
 * Parameter path: The owning diagnostic path, without the sampleRate member.
 * Parameter sampleRate: Resolved sample rate in Hz.
 * Returns: Whether the rate is positive and bounded.
 */
export function admitMotionSampleRate(
  collector: IAutoMovieViolationCollector,
  path: string,
  sampleRate: number,
): boolean {
  // An unbounded rate would never finish sampling, so it is refused with the
  // nonpositive ones rather than looped over.
  if (sampleRate > 0 && sampleRate !== Infinity) return true;
  collector.push(
    "range",
    `${path}.sampleRate`,
    `sampleRate must be > 0 and bounded, but was ${sampleRate}`,
    sampleRate,
  );
  return false;
}

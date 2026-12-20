/**
 * Exclusive wall-clock time and invocation count for one realization phase.
 *
 * Nested child phases subtract their elapsed time from enclosing parents so
 * summing `exclusiveMs` across all phases never double-counts.
 */
export interface IRealizationPhaseProfile {
  /** Non-overlapping exclusive wall-clock milliseconds spent in this phase. */
  exclusiveMs: number;

  /** Number of times this phase entered and completed. */
  calls: number;
}

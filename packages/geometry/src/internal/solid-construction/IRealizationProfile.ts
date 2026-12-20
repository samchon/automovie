import type { IRealizationCounters } from "./IRealizationCounters";
import type { IRealizationFamilyProfile } from "./IRealizationFamilyProfile";
import type { IRealizationPhaseProfile } from "./IRealizationPhaseProfile";

/**
 * Caller-owned mutable diagnostic record populated by `AutoMovieGeometryConstruction.realize`
 * when passed via `props.profile`.
 *
 * Leaving `props.profile` omitted skips all clock reads, frame allocations, and
 * counter updates. Timings are strictly diagnostic and never affect outputs.
 */
export interface IRealizationProfile {
  /** Total wall-clock milliseconds spent inside `realizeConstruction`. */
  totalMs: number;

  /** Exclusive wall-clock time and call count per realization phase. */
  readonly phases: Record<string, IRealizationPhaseProfile>;

  /** Exclusive wall-clock time, per-phase breakdown, and counts per family/owner. */
  readonly families: Record<string, IRealizationFamilyProfile>;

  /** Global operation and geometry counters for the realization pass. */
  readonly counters: IRealizationCounters;
}

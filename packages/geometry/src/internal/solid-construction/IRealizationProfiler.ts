import type { IRealizationFamilyProfile } from "./IRealizationFamilyProfile";
import type { IRealizationProfile } from "./IRealizationProfile";

/**
 * Package-private exclusive profiler handle threaded through realization
 * internals only when `props.profile` is supplied.
 */
export interface IRealizationProfiler {
  /** Caller-owned mutable output record. */
  readonly record: IRealizationProfile;

  /** True while executing inside `solidJoinNormalCheck`. */
  inNormalCheck: boolean;

  /**
   * Measure `fn` with stack-based exclusive subtraction, attributing exclusive
   * milliseconds to both `record.phases[phase]` and `record.families[family]`.
   */
  measure<T>(phase: string, family: string, kind: string, fn: () => T): T;

  /** Return or lazily create the per-family counter record for `family`. */
  family(family: string, kind?: string): IRealizationFamilyProfile;
}

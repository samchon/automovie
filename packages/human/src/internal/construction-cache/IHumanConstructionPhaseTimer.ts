/**
 * Stack-based exclusive phase timer interface used by opt-in construction
 * profiling (`#5146`).
 *
 * Nested `measure` invocations automatically subtract child elapsed time from
 * parent frames so every recorded `profile.phases[name].exclusiveMs` entry is
 * strictly non-overlapping.
 */
export interface IHumanConstructionPhaseTimer {
  /** Execute `fn` under exclusive phase `name` and return its result. */
  measure<T>(name: string, fn: () => T): T;
}

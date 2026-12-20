import type { IRealizationFamilyProfile } from "./IRealizationFamilyProfile";
import type { IRealizationPhaseProfile } from "./IRealizationPhaseProfile";
import type { IRealizationProfile } from "./IRealizationProfile";
import type { IRealizationProfiler } from "./IRealizationProfiler";
import type { IRealizationProfilerFrame } from "./IRealizationProfilerFrame";
import { createConstructionRealizationProfile } from "./createConstructionRealizationProfile";

/**
 * Create a stack-based exclusive profiler bound to a caller-owned
 * `IRealizationProfile`.
 *
 * Nested `measure` calls subtract child durations from their parent frame so
 * phase and family exclusive totals sum to `record.totalMs` without double
 * counting, even when a callback throws. Once `isActive()` returns `false`,
 * returned closures that retain the profiler execute callbacks directly and
 * route counter updates to a lazy detached sink without mutating `record`.
 */
export function createRealizationProfiler(
  record: IRealizationProfile,
  now: () => number = (): number => performance.now(),
  isActive: () => boolean = (): boolean => true,
): IRealizationProfiler {
  const stack: IRealizationProfilerFrame[] = [];
  let detachedRecord: IRealizationProfile | undefined;
  let detachedFamily: IRealizationFamilyProfile | undefined;

  /** Allocate a fresh zero-initialized per-family profile record. */
  function createFamilyProfile(
    name: string,
    kind: string,
  ): IRealizationFamilyProfile {
    return {
      family: name,
      kind,
      exclusiveMs: 0,
      phases: Object.create(null) as Record<string, IRealizationPhaseProfile>,
      loftsCreated: 0,
      loftsReused: 0,
      stationsIn: 0,
      stationsOut: 0,
      phasesIn: 0,
      phasesOut: 0,
      cycles: 0,
      verticesAdded: 0,
      trianglesEmitted: 0,
      seedCalls: 0,
      traceCalls: 0,
      railExplainCalls: 0,
      railExplainCacheHits: 0,
      ribbonCalls: 0,
      normalCheckRailCalls: 0,
      normalCheckRibbonCalls: 0,
      clampSteps: 0,
    };
  }

  /** Add exclusive milliseconds and one call to a phase map entry. */
  function addPhase(
    map: Record<string, IRealizationPhaseProfile>,
    phase: string,
    exclusiveMs: number,
  ): void {
    if (Object.prototype.hasOwnProperty.call(map, phase)) {
      const current: IRealizationPhaseProfile = map[phase]!;
      current.exclusiveMs += exclusiveMs;
      current.calls += 1;
      return;
    }
    const created: IRealizationPhaseProfile = { exclusiveMs, calls: 1 };
    Object.defineProperty(map, phase, {
      value: created,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  }

  /** Return or initialize the caller-owned family record for `name`. */
  function activeFamily(
    name: string,
    kind: string = "face",
  ): IRealizationFamilyProfile {
    if (Object.prototype.hasOwnProperty.call(record.families, name)) {
      const existing: IRealizationFamilyProfile = record.families[name]!;
      if (existing.kind === "face" && kind !== "face") existing.kind = kind;
      return existing;
    }
    const created: IRealizationFamilyProfile = createFamilyProfile(name, kind);
    Object.defineProperty(record.families, name, {
      value: created,
      writable: true,
      enumerable: true,
      configurable: true,
    });
    return created;
  }

  /** Return the active family record or a lazy detached sink once closed. */
  function family(
    name: string,
    kind: string = "face",
  ): IRealizationFamilyProfile {
    if (!isActive()) {
      detachedFamily ??= createFamilyProfile("", "detached");
      return detachedFamily;
    }
    return activeFamily(name, kind);
  }

  const profiler: IRealizationProfiler = {
    get record(): IRealizationProfile {
      if (!isActive()) {
        detachedRecord ??= createConstructionRealizationProfile();
        return detachedRecord;
      }
      return record;
    },
    inNormalCheck: false,
    family,
    measure<T>(phase: string, owner: string, kind: string, fn: () => T): T {
      if (!isActive()) return fn();
      const frame: IRealizationProfilerFrame = { start: now(), childMs: 0 };
      stack.push(frame);
      try {
        return fn();
      } finally {
        stack.pop();
        const elapsed: number = Math.max(0, now() - frame.start);
        const exclusive: number = Math.max(0, elapsed - frame.childMs);
        if (stack.length > 0) stack[stack.length - 1]!.childMs += elapsed;
        else record.totalMs += elapsed;
        addPhase(record.phases, phase, exclusive);
        const entry: IRealizationFamilyProfile = activeFamily(owner, kind);
        entry.exclusiveMs += exclusive;
        addPhase(entry.phases, phase, exclusive);
      }
    },
  };
  return profiler;
}

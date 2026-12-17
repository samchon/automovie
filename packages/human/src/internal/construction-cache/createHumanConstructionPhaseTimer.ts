import type { IHumanConstructionProfile } from "../construction-profile/IHumanConstructionProfile";
import type { IHumanConstructionPhaseTimer } from "./IHumanConstructionPhaseTimer";

/**
 * Create a lightweight stack-based exclusive phase timer bound to an optional
 * `IHumanConstructionProfile`.
 *
 * When `profile` is undefined, `measure` invokes the callback directly with no
 * clock reads, allocations, or state mutations. When `profile` is present,
 * nested `measure` calls subtract child durations from parent durations so
 * `profile.phases[name].exclusiveMs` reports non-overlapping exclusive time
 * even if a phase throws.
 *
 * @param profile Optional opt-in profile sink.
 * @param now Monotonic clock in milliseconds; defaults to `performance.now`.
 */
export function createHumanConstructionPhaseTimer(
  profile: IHumanConstructionProfile | undefined,
  now: () => number = (): number => performance.now(),
): IHumanConstructionPhaseTimer {
  if (profile === undefined) {
    return {
      measure<T>(_name: string, fn: () => T): T {
        return fn();
      },
    };
  }
  const activeProfile: IHumanConstructionProfile = profile;
  const stack: IPhaseFrame[] = [];
  return {
    measure<T>(name: string, fn: () => T): T {
      const frame: IPhaseFrame = { start: now(), childMs: 0 };
      stack.push(frame);
      try {
        return fn();
      } finally {
        stack.pop();
        const elapsed: number = Math.max(0, now() - frame.start);
        const exclusive: number = Math.max(0, elapsed - frame.childMs);
        if (stack.length > 0) stack[stack.length - 1]!.childMs += elapsed;
        const previous:
          | { readonly exclusiveMs: number; readonly calls: number }
          | undefined = activeProfile.phases[name];
        activeProfile.phases[name] =
          previous === undefined
            ? { exclusiveMs: exclusive, calls: 1 }
            : {
                exclusiveMs: previous.exclusiveMs + exclusive,
                calls: previous.calls + 1,
              };
      }
    },
  };
}

interface IPhaseFrame {
  readonly start: number;
  childMs: number;
}

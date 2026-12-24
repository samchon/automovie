import type {
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedViolation,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { IAskedDuration } from "./IAskedDuration";
import type { ITimed } from "./ITimed";
import { needsTime } from "./needsTime";

/**
 * Ask for the time that a movement needs to keep the limits of its rig.
 *
 * A movement that lasts `s` times as long has its speeds divided by `s` and its
 * accelerations by the square of `s`. So the least factor follows from what was found, for
 * each phase in which a limit is exceeded, and no trial is needed. The mass of a body on its
 * contacts does not scale so, which is why the caller may have to ask again.
 *
 * @param tolerance Seconds within which two times are one. A phase that would become longer by no
 *   more than that asks for nothing.
 */
export function stretchPhases(
  { schedule }: Pick<ITimed, "schedule">,
  violations: readonly IAutoMovieResolvedViolation[],
  tolerance: number,
): readonly IAskedDuration[] {
  const factors: Map<IAutoMovieResolvedPhase, readonly [factor: number, limit: IAutoMovieStagingOpponentLimit]> = new Map();
  for (const { of, interval, remains } of violations) {
    if (of.type !== "limit" || !needsTime({ of })) continue;
    const over: number = (of.limit.value + remains.value) / of.limit.value;
    const factor: number = of.field === "speed" ? over : Math.sqrt(over);
    for (const phase of schedule.phases) {
      const { start, end } = phase.interval;
      const inside: boolean =
        interval.start === interval.end
          ? start <= interval.start && interval.end <= end
          : start < interval.end && interval.start < end;
      if (inside && end > start && factor > (factors.get(phase)?.[0] ?? 1)) factors.set(phase, [factor, of]);
    }
  }
  return schedule.phases.flatMap((phase): readonly IAskedDuration[] => {
    const found: readonly [factor: number, limit: IAutoMovieStagingOpponentLimit] | undefined = factors.get(phase);
    if (found === undefined) return [];
    const [factor, limit] = found;
    const length: number = phase.interval.end - phase.interval.start;
    if ((factor - 1) * length <= tolerance) return [];
    return [
      {
        bound: {
          from: phase.from,
          to: phase.to,
          least: factor * length,
          most: Infinity,
          prefers: null,
          statement: null,
          limit,
        },
        statement: -1,
      },
    ];
  });
}

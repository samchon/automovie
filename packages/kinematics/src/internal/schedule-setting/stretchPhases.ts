import type {
  IAutoMovieResolvedPhase,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ITimed } from "../leg-solving/ITimed";
import type { IAskedDuration } from "./IAskedDuration";
import { missingTime } from "./missingTime";
import { needsTime } from "./needsTime";

/**
 * Ask for the time that a movement needs to keep the limits of its rig.
 *
 * A movement that lasts `s` times as long has its speeds divided by `s` and its
 * accelerations by the square of `s`. So the least factor follows from what every way through the
 * poses exceeds, for each phase in which a limit is exceeded, and no trial is needed. What the cubic
 * exceeds beyond that is left to further poses. The mass of a body on its contacts does not scale
 * so, which is why the caller may have to ask again.
 *
 * @param tolerance Seconds within which two times are one. A phase that would become longer by no
 *   more than that asks for nothing.
 */
export function stretchPhases(
  { schedule }: Pick<ITimed, "schedule">,
  violations: readonly AutoMovieKinematicsBaseChecking.IViolation[],
  tolerance: number,
): readonly IAskedDuration[] {
  const asked: Map<IAutoMovieResolvedPhase, readonly [more: number, limit: IAutoMovieStagingOpponentLimit]> = new Map();
  for (const { of, interval, certain = 0 } of violations) {
    if (of.type !== "limit" || !needsTime({ of, certain })) continue;
    for (const phase of schedule.phases) {
      const { start, end } = phase.interval;
      const inside: boolean =
        interval.start === interval.end
          ? start <= interval.start && interval.end <= end
          : start < interval.end && interval.start < end;
      if (!inside || end <= start) continue;
      const more: number = missingTime(
        of.limit.value + certain,
        of.limit.value,
        of.field === "speed" ? 1 : 2,
        end - start,
      );
      if (more > (asked.get(phase)?.[0] ?? 0)) asked.set(phase, [more, of]);
    }
  }
  return schedule.phases.flatMap((phase): readonly IAskedDuration[] => {
    const [more, limit] = asked.get(phase) ?? [0, null];
    if (limit === null || more <= tolerance) return [];
    return [
      {
        bound: {
          from: phase.from,
          to: phase.to,
          least: phase.interval.end - phase.interval.start + more,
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

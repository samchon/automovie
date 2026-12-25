import type {
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { bodiesOfFrame } from "../frame-owners/bodiesOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import type { IAskedDuration } from "./IAskedDuration";
import { missingTime } from "./missingTime";
import { needsTime } from "./needsTime";

/**
 * Ask for the time that a movement needs to keep the limits of its rig.
 *
 * A movement that lasts `s` times as long has its speeds divided by `s` and its
 * accelerations by the square of `s`. So the least factor follows from what every way through the
 * poses exceeds, for each phase (or body-owned scheduled-moment sub-span within a phase) in which
 * a limit is exceeded, and no trial is needed. What the cubic exceeds beyond that is left to
 * further poses. The mass of a body on its contacts does not scale so, which is why the caller
 * may have to ask again.
 *
 * @param tolerance Seconds within which two times are one. A span that would become longer by no
 *   more than that asks for nothing.
 */
export function stretchPhases(
  { staging, schedule }: Pick<ITimed, "staging" | "schedule">,
  violations: readonly AutoMovieKinematicsBaseChecking.IViolation[],
  tolerance: number,
): readonly IAskedDuration[] {
  const { seconds } = schedule;
  const lastPhaseEnd: number = schedule.phases.reduce(
    (most, { interval: { end } }) => (end > most ? end : most),
    -Infinity,
  );
  const bodyMoments = (bodies: Int32Array): readonly (readonly [moment: number, second: number])[] => {
    const bySecond: Map<number, number> = new Map();
    for (const one of staging.statements) {
      if (one.statement.type === "instant") continue;
      const touchesBody: boolean =
        one.bodies.some((body) => bodies.includes(body)) ||
        one.coordinates.some(({ body }) => bodies.includes(body)) ||
        one.frames.some((frame) =>
          bodiesOfFrame(frame).some((body) => bodies.includes(body)),
        );
      if (!touchesBody) continue;
      for (const moment of [one.from, one.to, ...one.moments]) {
        const second: number = seconds[moment]!;
        if (Number.isFinite(second) && !bySecond.has(second))
          bySecond.set(second, moment);
      }
    }
    return [...bySecond.entries()]
      .sort(([a], [b]) => a - b)
      .map(([second, moment]) => [moment, second] as const);
  };
  const asked: Map<
    string,
    {
      readonly from: number;
      readonly to: number;
      readonly start: number;
      readonly length: number;
      readonly more: number;
      readonly limit: IAutoMovieStagingOpponentLimit;
    }
  > = new Map();
  for (const { of, bodies, interval, certain = 0 } of violations) {
    if (of.type !== "limit" || !needsTime({ of, certain })) continue;
    const owned = bodyMoments(bodies);
    for (const phase of schedule.phases) {
      const { start: phaseStart, end: phaseEnd } = phase.interval;
      if (phaseEnd <= phaseStart) continue;
      const inner = owned.filter(
        ([, second]) => phaseStart < second && second < phaseEnd,
      );
      const cuts: readonly (readonly [moment: number, second: number])[] = [
        [phase.from, phaseStart],
        ...inner,
        [phase.to, phaseEnd],
      ];
      for (let index: number = 1; index < cuts.length; ++index) {
        const [from, start] = cuts[index - 1]!;
        const [to, end] = cuts[index]!;
        const isFinal: boolean = end === lastPhaseEnd;
        const inside: boolean =
          interval.start === interval.end
            ? start <= interval.start &&
              (interval.end < end || (isFinal && interval.end === end))
            : start < interval.end && interval.start < end;
        if (!inside || end <= start) continue;
        const length: number = end - start;
        const more: number = missingTime(
          of.limit.value + certain,
          of.limit.value,
          of.field === "speed" ? 1 : 2,
          length,
        );
        const key: string = `${from}/${to}/${start}/${end}`;
        if (more > (asked.get(key)?.more ?? 0))
          asked.set(key, { from, to, start, length, more, limit: of });
      }
    }
  }
  return [...asked.values()]
    .sort((a, b) => a.start - b.start)
    .flatMap(
      ({ from, to, length, more, limit }): readonly IAskedDuration[] => {
      if (more <= tolerance) return [];
      return [
        {
          bound: {
            from,
            to,
            least: length + more,
            most: Infinity,
            prefers: null,
            statement: null,
            limit,
          },
          statement: -1,
        },
      ];
    },
  );
}

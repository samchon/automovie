import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedViolation,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { isUnborne } from "../span-correcting/isUnborne";
import type { IMassAsked } from "./IMassAsked";
import { askLed } from "./askLed";
import { findOpenRoots } from "./findOpenRoots";
import { prepareRootSettlement } from "./prepareRootSettlement";

/**
 * Find the bodies of one step that their contacts do not bear.
 *
 * A body whose root its mass carries is moved again in any case. Where goals settle the way of a
 * root and it tips over, the balance comes before these goals, so its mass leads it from then on.
 * One on a way that nothing opens is asked over the whole phases in which it tips over, because its
 * mass sets off before that and comes back to its way behind it. A body without joints has
 * nothing with which it could shift its mass on such a way.
 *
 * @param before Those that were asked in earlier rounds. They are asked again.
 */
export function findTipped(
  timed: ITimed,
  step: number,
  { violations }: AutoMovieKinematicsBaseChecking.IChecked,
  before: readonly IMassAsked[],
): ITipped {
  const { staging, schedule, steps } = timed;
  let isSettled: ReturnType<typeof prepareRootSettlement> | undefined;
  let open: readonly IMovement.ILed[] | undefined;
  const nowByBody: Map<number, IAutoMovieMotionInterval[]> = new Map();
  for (const { body, from, to } of steps[step]!.stretches) {
    const entry: IAutoMovieMotionInterval = {
      start: schedule.seconds[from]!,
      end: schedule.seconds[to]!,
    };
    let list: IAutoMovieMotionInterval[] | undefined = nowByBody.get(body);
    if (list === undefined) {
      list = [];
      nowByBody.set(body, list);
    }
    list.push(entry);
  }
  const found: readonly IAutoMovieResolvedViolation[] = violations.filter(
    (one) => isUnborne(one) && one.bodies.some((body) => {
      const intervals: readonly IAutoMovieMotionInterval[] | undefined = nowByBody.get(body);
      return intervals !== undefined && intervals.some((own) => own.start <= one.worst && one.worst <= own.end);
    }),
  );
  const led: IMassAsked[] = before.filter(({ isLed }) => isLed);
  let isLedAnew = false;
  const times: Map<number, IAutoMovieMotionInterval> = new Map(
    before.filter(({ isLed }) => !isLed).map(({ body, interval }) => [
      body,
      interval,
    ]),
  );
  for (const { bodies, interval } of found)
    for (const body of bodies) {
      const own: readonly IAutoMovieMotionInterval[] = (nowByBody.get(body) ?? []).filter(
        (one) => overlapInTime(one, interval),
      );
      if (own.length === 0) continue;
      isSettled ??= prepareRootSettlement(timed);
      open ??= isSettled.partition(findOpenRoots(timed));
      const roots: readonly IMovement.ILed[] = open.filter(
        (one) => one.body === body && overlapInTime(one.interval, interval),
      );
      if (roots.length > 0) {
        const settled: readonly IMovement.ILed[] = roots.filter((one) =>
          isSettled!(body, one.interval),
        );
        for (const one of askLed(timed, step, settled)) {
          if (covers(led, one)) continue;
          isLedAnew = true;
          // A longer request can replace a shorter one at the same root.
          // Keep the other intervals so later retries see the full history.
          for (let i = led.length - 1; i >= 0; --i) {
            const prior = led[i]!;
            if (prior.body === body && one.interval.start <= prior.interval.start &&
                prior.interval.end <= one.interval.end &&
                (prior.until ?? prior.interval.end) <= (one.until ?? one.interval.end))
              led.splice(i, 1);
          }
          led.push(one);
        }
        continue;
      }
      const { rig } = staging.bodies[body]!;
      if (rig.mass === null || !rig.links.some(({ count }) => count > 0))
        continue;
      const within: IAutoMovieMotionInterval = {
        start: Math.min(...own.map(({ start }) => start)),
        end: Math.max(...own.map(({ end }) => end)),
      };
      const phases: readonly IAutoMovieMotionInterval[] = schedule.phases
        .map((phase) => phase.interval)
        .filter((phase) => overlapInTime(phase, interval) && overlapInTime(phase, within));
      const known: IAutoMovieMotionInterval | undefined = times.get(body);
      times.set(body, {
        start: Math.max(
          within.start,
          Math.min(
            known?.start ?? Infinity,
            ...phases.map(({ start }) => start),
          ),
        ),
        end: Math.min(
          within.end,
          Math.max(known?.end ?? -Infinity, ...phases.map(({ end }) => end)),
        ),
      });
    }
  return {
    violations: found,
    isLedAnew,
    asked: [
      ...led,
      ...Array.from(times, ([body, interval]) => ({
        body,
        interval,
        isLed: false,
      })),
    ],
  };
}

/**
 * Earlier leads must cover both the preview and the part finished now.
 * Touching intervals cover their union. Even a one-bit gap is new work.
 */
function covers(led: readonly IMassAsked[], one: IMassAsked): boolean {
  let read = one.interval.start;
  let done = read;
  const finish = one.until ?? one.interval.end;
  while (read < one.interval.end || done < finish) {
    const beforeRead = read;
    const beforeDone = done;
    for (const { body, interval, until } of led) {
      if (body !== one.body) continue;
      if (interval.start <= read) read = Math.max(read, interval.end);
      if (interval.start <= done) done = Math.max(done, until ?? interval.end);
    }
    if (read === beforeRead && done === beforeDone) return false;
  }
  return true;
}

/** What tips over in one step. */
interface ITipped {
  /** A root needs to be led over seconds no earlier round covered. */
  readonly isLedAnew: boolean;

  /** The violations that a movement of the mass can mend. */
  readonly violations: readonly IAutoMovieResolvedViolation[];

  /** Bodies among them that no round moves by itself, whose mass was not moved yet or has to be again. */
  readonly asked: readonly IMassAsked[];
}

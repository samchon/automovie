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
import { findLed } from "./findLed";

/**
 * Find the bodies of one step that their contacts do not bear.
 *
 * A body whose root its mass carries is moved again in any case. One on a known way is asked
 * over the whole phases in which it tips over, because its mass sets off before that and comes
 * back to its way behind it. A body without joints has nothing with which it could shift its
 * mass.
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
  let led: readonly IMovement.ILed[] | undefined;
  const now: readonly (IAutoMovieMotionInterval & { readonly body: number })[] = steps[step]!.stretches.map(
    ({ body, from, to }) => ({
      body,
      start: schedule.seconds[from]!,
      end: schedule.seconds[to]!,
    }),
  );
  const found: readonly IAutoMovieResolvedViolation[] = violations.filter(
    (one) => isUnborne(one) && now.some((own) => one.bodies.includes(own.body) && own.start <= one.worst && one.worst <= own.end),
  );
  const times: Map<number, IAutoMovieMotionInterval> = new Map(
    before.map(({ body, interval }) => [body, interval]),
  );
  for (const { bodies, interval } of found)
    for (const body of bodies) {
      const { rig } = staging.bodies[body]!;
      if (rig.mass === null || !rig.links.some(({ count }) => count > 0))
        continue;
      const own: readonly IAutoMovieMotionInterval[] = now.filter(
        (one) => one.body === body && overlapInTime(one, interval),
      );
      if (own.length === 0) continue;
      led ??= findLed(timed);
      if (led.some((one: IMovement.ILed): boolean => one.body === body && overlapInTime(one.interval, interval)))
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
    asked: Array.from(times, ([body, interval]) => ({
      body,
      interval,
      isLed: false,
    })),
  };
}

/** What tips over in one step. */
interface ITipped {
  /** The violations that a movement of the mass can mend. */
  readonly violations: readonly IAutoMovieResolvedViolation[];

  /** Bodies on a known way among them, whose mass was not moved yet or has to be again. */
  readonly asked: readonly IMassAsked[];
}

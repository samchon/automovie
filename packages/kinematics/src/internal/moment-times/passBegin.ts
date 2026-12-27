import type { IAutoMovieResolvedDuration } from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentGround } from "./IMomentGround";
import type { IMomentPlan } from "./IMomentPlan";
import { callOff } from "./callOff";
import { hasPassed } from "./hasPassed";

/**
 * The first plan behind what has passed.
 *
 * Every moment that calls something off and has passed does so again, in the order of the
 * seconds, because the list of durations still holds what it ended. The end of what it called
 * off is that second, also where the caller hands over the end that was planned before.
 *
 * A duration between two moments that have passed asks nothing. One that would have brought
 * its moment before an event is still late.
 *
 * @param ground What the staging says, by `prepareGround`.
 */
export function passBegin(
  props: AutoMovieKinematicsMomentTimes.IProps,
  ground: IMomentGround,
  first: IMomentPlan,
  past: AutoMovieKinematicsMomentTimes.IPast,
): IMomentPlan {
  const { durations, cuts, tolerance }: AutoMovieKinematicsMomentTimes.IProps = props;
  const isPassed = (moment: number): boolean => hasPassed(past, moment);
  const seconds: Float64Array = past.seconds.map(
    (second: number, moment: number): number =>
      isPassed(moment) ? second : Infinity,
  );
  let plan: IMomentPlan = {
    ...first,
    seconds: first.seconds.map(
      (second: number | null, moment: number): number | null =>
        isPassed(moment) ? seconds[moment] : second,
    ),
    never: new Set(
      [...first.never].filter((moment: number): boolean => !isPassed(moment)),
    ),
    now: past.second,
    wishes: new Map(
      past.curved.map(({ duration, seconds: wanted }): [number, number] => [
        duration,
        wanted,
      ]),
    ),
  };
  const calls: readonly number[] = [...new Set(cuts.map(({ moment }): number => moment))]
    .filter(isPassed)
    .sort((a: number, b: number): number => seconds[a] - seconds[b] || a - b);
  for (const cut of calls) {
    const ended: ReadonlySet<number> = new Set(cuts
      .filter(({ moment, to }): boolean => moment === cut && !(seconds[to] < seconds[cut]))
      .map(({ to }): number => to));
    plan = callOff(props, ground, plan, {
      seconds: seconds.map((second: number, moment: number): number => ended.has(moment) ? Infinity : second),
      rows: [], late: plan.late, wishes: plan.wishes, given: [], told: [],
    }, cut);
    // The following call must see the actual end established by this one.
    for (const to of ended) seconds[to] = plan.seconds[to] ?? Infinity;
  }
  const passed: Set<number> = new Set();
  const late: Set<number> = new Set();
  durations.forEach((
    duration: IAutoMovieResolvedDuration,
    index: number,
  ): void => {
    const [from, to] = [plan.seconds[duration.from], plan.seconds[duration.to]];
    if (
      plan.left.has(index) || from === null || to === null || !(Math.max(from, to) <= past.second)
    )
      return;
    passed.add(index);
    if (
      duration.most < 0 && to - from > duration.most + tolerance && ground.own[index]
    )
      late.add(index);
  });
  return { ...plan, passed, late, before: seconds };
}

import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";
import { isWeighed } from "./isWeighed";

/**
 * The times in which the root of a body moves as its mass does, in order of time.
 *
 * It is so where a body has an open root and nothing gives its place. A thing without joints
 * rests on what bears it as long as something does, so only one that nothing touches is left
 * to its weight. A body that weighs nothing has no such movement and stays where it was.
 *
 * Where a round side that is turned leads the root, its mass does not, and neither where a run of loose
 * things moves the body by itself.
 *
 * What bears the body may change within such a time. The mass is found over all of it at
 * once, because what comes later decides how it sets off.
 */
export function findLed(timed: ITimed): readonly IMovement.ILed[] {
  const { staging, schedule, holders, rolling, requests } = timed;
  const found: IMovement.ILed[] = [];
  for (const { body, interval, by } of rootSections(timed, true)) {
    const { fixed, rig } = staging.bodies[body]!;
    if (by !== "rest" || fixed || !isWeighed(rig)) continue;
    const isJointed: boolean = rig.links.some(({ count }) => count > 0);
    const isAlone: boolean = holders.some((held) => {
      const phase = schedule.phases[held.phase]!.interval;
      return (
        held.body === body && held.relations.length === 0 && interval.start <= phase.start && phase.end <= interval.end
      );
    });
    if (!isJointed && !isAlone) continue;
    const driven: readonly IMovement.ILed[] = [
      ...rolling.led,
      ...requests.flatMap(({ members }) => members.flatMap((
        { part, from, to },
      ) =>
        part.loose === null ? [{ body: part.body, interval: { start: schedule.seconds[from]!, end: schedule.seconds[to]! } }] : [])),
    ].filter((one) => one.body === body);
    for (const { start, end } of driven.reduce(without, [interval])) {
      const before: number = found.findIndex(
        (one) => one.body === body && one.interval.end === start,
      );
      if (before === -1) found.push({ body, interval: { start, end } });
      else found[before] =
        { body, interval: { start: found[before]!.interval.start, end } };
    }
  }
  return found;
}

/** What is left of some times without another one. */
function without(
  times: readonly IAutoMovieMotionInterval[],
  { interval }: IMovement.ILed,
): readonly IAutoMovieMotionInterval[] {
  return times.flatMap(({ start, end }) =>
    [
      { start, end: Math.min(end, interval.start) },
      { start: Math.max(start, interval.end), end },
    ].filter((one) => one.start < one.end),
  );
}

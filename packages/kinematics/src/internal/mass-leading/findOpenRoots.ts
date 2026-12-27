import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { placesRootAlone } from "../contact-resting/placesRootAlone";
import { holderLink } from "../frame-owners/holderLink";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { statementInterval } from "../schedule-setting/statementInterval";
import { holdsRootWhole } from "../solve-order/holdsRootWhole";
import { approachOf } from "../target-solving/approachOf";
import { isWeighed } from "./isWeighed";

/**
 * The times in which nothing gives the root of a weighed body its place, in order of time.
 *
 * It is so where a body has an open root and nothing gives its place. A thing without joints
 * rests on what bears it as long as something does, so only one that nothing touches is left
 * to its weight. A body that weighs nothing has no such movement and stays where it was.
 *
 * A stationary root anchor can hold only part of a section in the same axes. That part, a rolling
 * lead, the movement of a loose body and the stated approach of a thing without joints all take
 * precedence over the mass.
 *
 * What bears the body may change within such a time.
 *
 * @param sections Root sections of this plan with the declared bases applied.
 */
export function findOpenRoots(
  timed: ITimed,
  sections: readonly IRootSection[] = rootSections(timed, true),
): readonly IMovement.ILed[] {
  const { staging, schedule, rolling, requests } = timed;
  const found: IMovement.ILed[] = [];
  for (const { body, interval, by } of sections) {
    const { fixed, rig } = staging.bodies[body]!;
    if (by !== "rest" || fixed || !isWeighed(rig)) continue;
    const isJointed: boolean = rig.links.some(({ count }) => count > 0);
    const free = unanchored(timed, body, interval, isJointed);
    if (free.length === 0) continue;
    const driven: readonly IMovement.ILed[] = [
      ...rolling.led,
      ...requests.flatMap(({ members }) => members.flatMap((
        { part, from, to },
      ) =>
        part.loose === null ? [{ body: part.body, interval: { start: schedule.seconds[from]!, end: schedule.seconds[to]! } }] : [])),
      ...(isJointed ? [] : approachesOf(timed, body, interval.start)),
    ].filter((one) => one.body === body);
    for (const { start, end } of driven.reduce(without, free)) {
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

/**
 * A section in one frame may cover both a guided and a free phase. A rigid body needs
 * no mass trajectory while guided. A jointed body keeps one unless a single stationary
 * relation fixes the root in all six directions.
 */
function unanchored(
  { staging, schedule, holders }: ITimed,
  body: number,
  interval: IAutoMovieMotionInterval,
  isJointed: boolean,
): readonly IAutoMovieMotionInterval[] {
  const free: IAutoMovieMotionInterval[] = [];
  let from: number = interval.start;
  for (const held of holders) {
    if (held.body !== body) continue;
    const { start, end } = schedule.phases[held.phase]!.interval;
    if (end <= interval.start || interval.end <= start) continue;
    if (held.relations.length === 0) continue;
    if (isJointed) {
      let anchors: number = 0;
      for (const index of held.relations) {
        const relation: IAutoMovieResolvedStatement = staging.statements[index]!;
        if (!holdsRootWhole(staging, relation, body)) continue;
        const link: ReturnType<typeof holderLink> = holderLink(
          staging,
          body,
          index,
        );
        if (link === null || (link.body >= 0 &&
          (!staging.bodies[link.body]!.fixed ||
            !holdsRootWhole(staging, relation, link.body))))
          continue;
        if (++anchors > 1) break;
      }
      if (anchors !== 1) continue;
    }
    if (from < start) free.push({ start: from, end: start });
    from = end;
  }
  if (from === interval.start) return [interval];
  if (from < interval.end) free.push({ start: from, end: interval.end });
  return free;
}

/**
 * The times in which a thing without joints is led to a contact that states its approach.
 *
 * @param since Second at which an approach sets off that does not state its begin.
 */
function approachesOf(
  timed: ITimed,
  body: number,
  since: number,
): readonly IMovement.ILed[] {
  const { staging, schedule: { seconds } } = timed;
  return staging.statements.flatMap(
    (resolved, number): readonly IMovement.ILed[] => {
      if (!placesRootAlone(timed, body, number)) return [];
      const { from } = approachOf(resolved)!;
      return [
        {
          body,
          interval: {
            start: from === null ? since : seconds[from]!,
            end: statementInterval(staging, seconds, number).start,
          },
        },
      ];
    },
  );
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

import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { holdOf } from "../contact-resting/holdOf";
import { holderLink } from "../frame-owners/holderLink";
import { liveBodiesOfFrame } from "../frame-owners/liveBodiesOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import type { IPlayedWay } from "../way-playing/IPlayedWay";
import { waysOfRoot } from "../way-playing/waysOfRoot";
import type { IRootSection } from "./IRootSection";
import { basesAt } from "./basesAt";

/**
 * Tell for each second of each body what gives its root a place.
 *
 * A base with places of the root counts first, because it states them along the way that
 * the root has. Then a way counts, then a relation that holds the link of the root in
 * every direction. Neighbours with one answer are one section. The sections stand in
 * order of time, and at one second a holder before what it holds.
 *
 * @param based Whether the bases are looked at. Without them the ways show on which a base
 *   lies.
 */
export function rootSections(
  timed: ITimed,
  based: boolean,
): readonly IRootSection[] {
  const { staging, schedule, holders } = timed;
  const sections: IRootSection[] = [];
  for (const body of staging.bodies.keys()) {
    const ways: readonly IPlayedWay[] = waysOfRoot(timed, body);
    for (const held of holders) {
      if (held.body !== body) continue;
      const phase: IAutoMovieMotionInterval = schedule.phases[held.phase]!.interval;
      const borders: readonly number[] = Array.from(
        new Set([
          phase.start,
          ...ways.flatMap(({ interval }) => [interval.start, interval.end]).filter((
            at,
          ) => phase.start < at && at < phase.end),
          phase.end,
        ]),
      ).sort((a, b) => a - b);
      // A staging without length has one phase whose begin is its end.
      const spans: readonly IAutoMovieMotionInterval[] =
        borders.length === 1
          ? [phase]
          : borders.slice(1).map(
              (end, index): IAutoMovieMotionInterval => ({
                start: borders[index]!,
                end,
              }),
            );
      for (const interval of spans) {
        const last: IRootSection | undefined = sections.at(-1);
        const by: IRootSection["by"] =
          based && isBased(timed, body, interval)
            ? "base"
            : giverOf(timed, held, ways, interval, last);
        if (
          last !== undefined &&
          last.body === body &&
          last.holder === held.holder &&
          last.by === by
        )
          sections[sections.length -
            1] =
            { ...last, interval: { start: last.interval.start, end: interval.end } };
        else sections.push({ body, interval, holder: held.holder, depth: depthOf(timed, body, held.phase, []), by });
      }
    }
  }
  return sections.sort(
    (a, b) => a.interval.start - b.interval.start || a.depth - b.depth || a.body - b.body,
  );
}

/** Whether a base states places of the root during a section. */
function isBased(
  { staging, schedule }: ITimed,
  body: number,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  return basesAt(staging, schedule.seconds, (start + end) / 2).some((
    number,
  ) => {
    const { statement, bodies } = staging.statements[number]!;
    return statement.type === "base" && statement.root !== undefined && bodies[0] === body;
  });
}

function giverOf(
  { staging }: ITimed,
  { body, holder, relations }: AutoMovieKinematicsHolderReading.IHeld,
  ways: readonly IPlayedWay[],
  { start, end }: IAutoMovieMotionInterval,
  last: IRootSection | undefined,
): IRootSection["by"] {
  const way: IPlayedWay | undefined = ways.find(
    ({ interval }) => interval.start <= start && end <= interval.end,
  );
  if (way !== undefined) return way;
  if (staging.bodies[body]!.fixed) return "rest";
  const whole = (relation: number): boolean => holdsRoot(
    staging,
    body,
    relation,
  );
  if (holder !== -1 && whole(holder)) return holder;
  // Two grips on different links have no common axes. The grip that was
  // already carrying the root still fixes its entire motion until release.
  // Write that motion in the world, leaving both grips for the solve to check.
  if (
    holder === -1 &&
    last?.body === body &&
    last.interval.end === start &&
    typeof last.by === "number" &&
    relations.length > 1 &&
    relations.includes(last.by) &&
    relations.every(whole)
  )
    return last.by;
  // A frame of the world leads as well, although it is no holder with axes of its own.
  if (
    holder === -1 &&
    relations.length === 1 &&
    whole(relations[0]!) &&
    holderLink(staging, body, relations[0]!)?.body === -1
  )
    return relations[0]!;
  return "rest";
}

/** Whether a relation holds a body so that no joint of its own lies between it and the root. */
function holdsRoot(
  staging: IAutoMovieResolvedStaging,
  body: number,
  relation: number,
): boolean {
  const { statement, frames } = staging.statements[relation]!;
  if (statement.type !== "relation" || statement.meet !== "frames")
    return false;
  const own: IAutoMovieResolvedFrame | undefined = frames
    .slice(0, 2)
    .find((frame) => frame.type === "fixed" && frame.body === body);
  if (own?.type !== "fixed" || holderLink(staging, body, relation) === null)
    return false;
  const { links } = staging.bodies[body]!.rig;
  for (let link: number = own.link; link > 0; link = links[link]!.parent)
    if (
    links[link]!.count >
    0
  )
    return false;
  const hold: ReturnType<typeof holdOf> = holdOf(staging, relation);
  return Reading.DIRECTION_NAMES.every((name) => {
    const direction: (typeof hold)[typeof name] = hold[name];
    return direction === undefined || direction.type === "held" || direction.type === "kept";
  });
}

/**
 * How many bodies have to be placed before one is: what bears it, those in whose frame its way
 * is stated, and what these need themselves.
 *
 * @param open Bodies that ask, so a ring of them ends.
 */
function depthOf(
  timed: ITimed,
  body: number,
  phase: number,
  open: readonly number[],
): number {
  const { staging, schedule, holders } = timed;
  const { start, end }: IAutoMovieMotionInterval = schedule.phases[phase]!.interval;
  const holder: number = holders.find((one) => one.body === body && one.phase === phase)?.holder ??
    -1;
  const bearer: number = holder === -1
    ? -1
    : (holderLink(staging, body, holder)?.body ?? -1);
  const beside: readonly number[] = waysOfRoot(timed, body).flatMap(({ way, interval }) =>
    interval.start <= end && start <= interval.end
      ? liveBodiesOfFrame(way.in, schedule.seconds, Math.max(start, interval.start))
      : [],
  );
  const sources: readonly number[] = [bearer, ...beside].filter(
    (one) => one !== -1 && one !== body && !open.includes(one),
  );
  return sources.reduce(
    (deepest, one) =>
      Math.max(deepest, 1 + depthOf(timed, one, phase, [...open, body])),
    0,
  );
}

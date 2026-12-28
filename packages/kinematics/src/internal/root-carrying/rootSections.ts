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
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IPlayedWay } from "../way-playing/IPlayedWay";
import { waysOfRoot } from "../way-playing/waysOfRoot";
import type { IRootSection } from "./IRootSection";
import { derivedBearer } from "./derivedBearer";

/**
 * Tell for each second of each body what gives its root a place.
 *
 * A base with places of the root counts first, because it states them along the way that
 * the root has. Then a way counts, then a relation that holds the link of the root in
 * every direction. Neighbours with one answer are one section. The sections stand in
 * order of time, and at one second a holder before what it holds. What was prepared from the
 * same staging, seconds, holders and ways is the answer.
 *
 * @param based Whether the bases are looked at. Without them the ways show on which a base
 *   lies.
 */
export function rootSections(
  timed: ITimed,
  based: boolean,
): readonly IRootSection[] {
  const { staging, schedule, roots } = timed;
  if (
    based && roots?.staging === staging && roots.schedule === schedule &&
    roots.holders === timed.holders && roots.ways === timed.ways
  )
    return roots.sections;
  const holders: readonly IHeld[][] = staging.bodies.map((): IHeld[] => []);
  for (const held of timed.holders) holders[held.body]?.push(held);
  const bases: ReadonlyMap<number, readonly IAutoMovieMotionInterval[]> = based
    ? listBases(timed)
    : new Map();
  const sections: IRootSection[] = [];
  for (const body of staging.bodies.keys()) {
    const ways: readonly IPlayedWay[] = waysOfRoot(timed, body);
    for (const held of holders[body]!) {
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
        const middle: number = (interval.start + interval.end) / 2;
        const by: IRootSection["by"] =
          bases.get(body)?.some(
            ({ start, end }) => start <= middle && middle <= end,
          )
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
        else sections.push({ body, interval, holder: held.holder, depth: depthOf(timed, holders, body, held.phase, []), by });
      }
    }
  }
  return sections.sort(
    (a, b) => a.interval.start - b.interval.start || a.depth - b.depth || a.body - b.body,
  );
}

/** When a base states places of the root, by body. */
function listBases(
  { staging, schedule }: ITimed,
): ReadonlyMap<number, readonly IAutoMovieMotionInterval[]> {
  const bases: Map<number, IAutoMovieMotionInterval[]> = new Map();
  for (const [number, { statement, bodies }] of staging.statements.entries()) {
    if (statement.type !== "base" || statement.root === undefined) continue;
    const interval: IAutoMovieMotionInterval = statementInterval(
      staging,
      schedule.seconds,
      number,
    );
    const own: IAutoMovieMotionInterval[] | undefined = bases.get(bodies[0]!);
    if (own === undefined) bases.set(bodies[0]!, [interval]);
    else own.push(interval);
  }
  return bases;
}

function giverOf(
  { staging }: ITimed,
  { body, holder, relations }: IHeld,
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
  // What the joints meet beside it, as the soles below a seated body, changes nothing of that.
  // Two that hold the root as a whole may ask for different places, so neither leads alone.
  if (holder === -1) {
    const anchors: Int32Array = relations.filter(whole);
    if (
      anchors.length === 1 &&
      (holderLink(staging, body, anchors[0]!)?.body === -1 ||
        derivedBearer(staging, body, anchors[0]!) !== null)
    )
      return anchors[0]!;
  }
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
  if (own?.type !== "fixed" ||
      (holderLink(staging, body, relation) === null && derivedBearer(staging, body, relation) === null))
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
 * @param holders The holders of each body.
 * @param open Bodies that ask, so a ring of them ends.
 */
function depthOf(
  timed: ITimed,
  holders: readonly (readonly IHeld[])[],
  body: number,
  phase: number,
  open: readonly number[],
): number {
  const { staging, schedule } = timed;
  const { start, end }: IAutoMovieMotionInterval = schedule.phases[phase]!.interval;
  const held = holders[body]!.find((one) => one.phase === phase);
  const holder = held?.holder ?? -1;
  const bearer: number = holder === -1
    ? -1
    : (holderLink(staging, body, holder)?.body ?? -1);
  const beside: readonly number[] = waysOfRoot(timed, body).flatMap(
    ({ way, interval }) =>
      interval.start <= end && start <= interval.end
        ? liveBodiesOfFrame(
            way.in,
            schedule.seconds,
            Math.max(start, interval.start),
          )
        : [],
  );
  const derived = holder === -1 && held ? Array.from(held.relations).flatMap((relation) => {
    const frame = derivedBearer(staging, body, relation);
    return frame && holdsRoot(staging, body, relation)
      ? liveBodiesOfFrame(frame, schedule.seconds, start)
      : [];
  }) : [];
  const sources: readonly number[] = [bearer, ...beside, ...derived].filter(
    (one) => one !== -1 && one !== body && !open.includes(one),
  );
  return sources.reduce(
    (deepest, one) =>
      Math.max(
        deepest,
        1 + depthOf(timed, holders, one, phase, [...open, body]),
      ),
    0,
  );
}

type IHeld = AutoMovieKinematicsHolderReading.IHeld;

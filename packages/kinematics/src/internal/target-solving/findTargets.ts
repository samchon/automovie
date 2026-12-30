import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { holdsPlace } from "../contact-resting/holdsPlace";
import { isRolled } from "../contact-resting/isRolled";
import { placesRootAlone } from "../contact-resting/placesRootAlone";
import { prepareActivity } from "../frame-moving/prepareActivity";
import type { IStated } from "../joint-keeping/IStated";
import { freedBy } from "../joint-keeping/freedBy";
import { isRated } from "../joint-keeping/isRated";
import { openTied } from "../joint-keeping/openTied";
import { statedBy } from "../joint-keeping/statedBy";
import type { ITimed } from "../leg-solving/ITimed";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootGiver } from "../root-carrying/rootGiver";
import { rootSections } from "../root-carrying/rootSections";
import { statementInterval } from "../schedule-setting/statementInterval";
import { uniteUnknowns } from "../span-correcting/uniteUnknowns";
import type { ITarget } from "./ITarget";
import { approachOf } from "./approachOf";

/**
 * Find the seconds at which one step needs a solved pose.
 *
 * Such a second is the moment of a wish or of a key, or the begin or the end of a relation, a
 * coupling or a path, when it reads a joint without a base there. An explicit approach
 * also needs a target for the joints a base lets it move. A wish asks for a pose also when it reads a
 * root that nothing places. A relation or a path does not do so by the root alone, because
 * the mass places that root and the joints follow. A relation that no joint can meet does, as a
 * seat below a pelvis (`placesRootAlone`). A coordinate that runs at a rate arrives
 * nowhere, so its path asks for none.
 *
 * What opens for such a pose takes along what the couplings of its rig tie to it (`openTied`).
 *
 * @param step Number of the step. A second that an earlier one has finished is not asked again.
 */
export function findTargets(timed: ITimed, step: number): readonly ITarget[] {
  const { staging, reads, schedule, steps } = timed;
  const { seconds } = schedule;
  const activity = prepareActivity(staging, seconds);
  const sections: readonly IRootSection[] = rootSections(timed, true);
  const isNow = (body: number, second: number): boolean => {
    const begin: number = seconds[staging.bodies[body]!.from]!;
    return steps[step]!.stretches.some((one) => {
      const from: number = seconds[one.from]!;
      return one.body === body && (from < second || (from === second && second === begin)) && second <= seconds[one.to]!;
    });
  };

  const asked: Map<number, number[]> = new Map();
  const baseStarts: { readonly time: number; readonly number: number }[] = [];
  const baseEnds: { readonly time: number; readonly number: number }[] = [];
  const activeStarts: { readonly time: number; readonly number: number }[] = [];
  const activeEnds: { readonly time: number; readonly number: number }[] = [];
  const keyMoments: Map<number, number[]> = new Map();
  const intervals: (IAutoMovieMotionInterval | undefined)[] = new Array(
    staging.statements.length,
  );

  for (let number: number = 0; number < staging.statements.length; ++number) {
    const resolved = staging.statements[number]!;
    const { type } = resolved.statement;
    if (type === "base") {
      const interval: IAutoMovieMotionInterval = statementInterval(
        staging,
        seconds,
        number,
      );
      if (interval.start <= interval.end) {
        baseStarts.push({ time: interval.start, number });
        baseEnds.push({ time: interval.end, number });
      }
      continue;
    }
    if (
      type !== "goal" &&
      type !== "relation" &&
      type !== "coupling" &&
      type !== "path" &&
      type !== "keys"
    )
      continue;
    if (type === "keys") {
      const seenKeySeconds: Set<number> = new Set();
      for (const { moment } of activity.keys(resolved).keys) {
        const second: number = seconds[moment]!;
        if (!(second < Infinity) || seenKeySeconds.has(second)) continue;
        seenKeySeconds.add(second);
        let kList: number[] | undefined = keyMoments.get(second);
        if (kList === undefined) {
          kList = [];
          keyMoments.set(second, kList);
        }
        kList.push(number);
        let list: number[] | undefined = asked.get(second);
        if (list === undefined) {
          list = [];
          asked.set(second, list);
        }
        list.push(number);
      }
      continue;
    }
    const interval: IAutoMovieMotionInterval = statementInterval(
      staging,
      seconds,
      number,
    );
    intervals[number] = interval;
    if (interval.start <= interval.end) {
      activeStarts.push({ time: interval.start, number });
      activeEnds.push({ time: interval.end, number });
    }
    if (isRun(resolved)) continue;
    const { start, end } = interval;
    let startList: number[] | undefined = asked.get(start);
    if (startList === undefined) {
      startList = [];
      asked.set(start, startList);
    }
    startList.push(number);
    if (end !== start) {
      let endList: number[] | undefined = asked.get(end);
      if (endList === undefined) {
        endList = [];
        asked.set(end, endList);
      }
      endList.push(number);
    }
  }

  const byTime = (
    a: { readonly time: number; readonly number: number },
    b: { readonly time: number; readonly number: number },
  ): number => (a.time !== b.time ? a.time - b.time : a.number - b.number);
  baseStarts.sort(byTime);
  baseEnds.sort(byTime);
  activeStarts.sort(byTime);
  activeEnds.sort(byTime);

  const openBases: Set<number> = new Set();
  const openActive: Set<number> = new Set();
  let baseStartPtr: number = 0;
  let baseEndPtr: number = 0;
  let activeStartPtr: number = 0;
  let activeEndPtr: number = 0;
  let basesDirty: boolean = true;
  let activeDirty: boolean = true;
  let cachedBases: readonly number[] = [];
  let cachedActiveIntervals: readonly number[] = [];

  return [...asked]
    .sort(([a], [b]) => a - b)
    .flatMap(([second, statements]): readonly ITarget[] => {
      // Activate intervals with start <= second before expiring end < second so
      // both ending and starting rows at a shared boundary are present.
      while (baseStartPtr < baseStarts.length && baseStarts[baseStartPtr]!.time <= second) {
        openBases.add(baseStarts[baseStartPtr]!.number);
        ++baseStartPtr;
        basesDirty = true;
      }
      while (baseEndPtr < baseEnds.length && baseEnds[baseEndPtr]!.time < second) {
        openBases.delete(baseEnds[baseEndPtr]!.number);
        ++baseEndPtr;
        basesDirty = true;
      }
      if (basesDirty) {
        cachedBases = Array.from(openBases).sort((a, b) => a - b);
        basesDirty = false;
      }

      while (activeStartPtr < activeStarts.length && activeStarts[activeStartPtr]!.time <= second) {
        openActive.add(activeStarts[activeStartPtr]!.number);
        ++activeStartPtr;
        activeDirty = true;
      }
      while (activeEndPtr < activeEnds.length && activeEnds[activeEndPtr]!.time < second) {
        openActive.delete(activeEnds[activeEndPtr]!.number);
        ++activeEndPtr;
        activeDirty = true;
      }
      if (activeDirty) {
        cachedActiveIntervals = Array.from(openActive).sort((a, b) => a - b);
        activeDirty = false;
      }

      const bases: readonly number[] = cachedBases;
      const stated: IStated = statedBy(staging, bases);
      const freed: ReturnType<typeof freedBy> = freedBy(staging, bases);
      const keysHere: readonly number[] | undefined = keyMoments.get(second);
      const active: readonly number[] =
        keysHere === undefined
          ? cachedActiveIntervals
          : [...cachedActiveIntervals, ...keysHere].sort((a, b) => a - b);

      const sectionCache: Map<number, IRootSection | null> = new Map();
      const sectionOf = (body: number): IRootSection | null => {
        if (sectionCache.has(body)) return sectionCache.get(body)!;
        const begin: number = seconds[staging.bodies[body]!.from]!;
        const found: IRootSection | null =
          sections.find(
            ({ body: other, interval: { start, end } }) =>
              other === body &&
              (start < second || (start === begin && start === second)) &&
              second <= end,
          ) ?? null;
        sectionCache.set(body, found);
        return found;
      };
      const giver = (body: number): IRootSection["by"] | null =>
        sectionOf(body)?.by ?? rootGiver(timed, sections, body, second);
      const isUnplaced = (body: number): boolean =>
        staging.bodies[body]!.start === null && second === seconds[staging.bodies[body]!.from]!;
      const isWished = (body: number): boolean =>
        active.some(
          (number) =>
            staging.statements[number]!.statement.type === "goal" &&
            reads.statements[number]!.may.some((one) => one.body === body && one.root),
        );
      const isStatedRoot = (body: number): boolean =>
        active.some((number) => {
          const { statement, frames } = staging.statements[number]!;
          if (statement.type !== "goal") return false;
          if (statement.roots !== undefined)
            return reads.statements[number]!.may.some(
              (one) => one.body === body && one.root,
            );
          return (
            statement.aim.type === "frame" &&
            frames[1]?.type === "fixed" &&
            frames[1].body === body &&
            frames[1].link === 0 &&
            reads.statements[number]!.may.some(
              (one) =>
                one.body === body && one.root && one.coordinates.length === 0,
            )
          );
        });
      /** A body stands where it is declared at its own begin. */
      const isSeated = (body: number): boolean =>
        (staging.bodies[body]!.start === null || second !== seconds[staging.bodies[body]!.from]!) &&
        active.some((number) => placesRootAlone(timed, body, number));
      const isFree = (body: number): boolean =>
        giver(body) === "rest" &&
        ((!staging.bodies[body]!.fixed && (isWished(body) || isUnplaced(body) || isSeated(body))) ||
          isStatedRoot(body));

      /** Whether rolling, a rate or a base that lets nothing go decides a coordinate. */
      const isDecided = (body: number, one: number): boolean =>
        isRolled(timed, body, one, second) || isRated(timed, body, one, second) || !freed(body, one);
      const collectMovable = (
        number: number,
        seen: Set<number>,
        viaHolder: boolean = false,
      ): readonly IAutoMovieResolvedPart.IUnknown[] => {
        if (seen.has(number) || isRun(staging.statements[number]!)) return [];
        seen.add(number);
        const isRelation: boolean = staging.statements[number]!.statement.type === "relation";
        const resolved = staging.statements[number]!;
        const waits = resolved.statement.type === "keys" ? activity.keys(resolved).waiting(second) : undefined;
        // When walking from a carried body to its holding relation, read `unknowns` so a `lead: 1`
        // carrying relation still opens its bearer for goals/paths on the carried body.
        const entries = viaHolder
          ? reads.statements[number]!.unknowns
          : reads.statements[number]!.may;
        return entries.flatMap((
          { body, root, coordinates },
        ): readonly IAutoMovieResolvedPart.IUnknown[] => {
          const section: IRootSection | null = sectionOf(body);
          const holder: IRootSection["by"] | null = section?.by ?? giver(body);
          const holderRelation: number =
            typeof holder === "number"
              ? holder
              : section !== null && section.holder >= 0
                ? section.holder
                : -1;
          const carried: readonly IAutoMovieResolvedPart.IUnknown[] =
            (!isRelation || viaHolder) && root && holderRelation >= 0
              ? collectMovable(holderRelation, seen, true)
              : [];
          if (!isNow(body, second)) return carried;
          const { rig } = staging.bodies[body]!;
          return [
            {
              body,
              // A single grip can carry the position even with open turns.
              // When another holder takes over, both meet the load where
              // it was brought unless the load has a target of its own.
              root: root && (typeof holder === "number" || isFree(body) ||
                (section?.holder === number && section.by === "rest" &&
                  section.interval.start < second && !staging.bodies[body]!.fixed &&
                  holdsPlace(staging, body, number) &&
                  !reads.bodies[body]!.root.some((other) =>
                    other !== number && openActive.has(other) && holdsPlace(staging, body, other)))),
              coordinates: coordinates.filter(
                (one) =>
                  !waits?.has(one) && !isDecided(body, one) && rig.coordinates[one]!.least < rig.coordinates[one]!.most,
              ),
            },
            ...carried,
          ];
        });
      };
      const movable = (
        number: number,
      ): readonly IAutoMovieResolvedPart.IUnknown[] =>
        collectMovable(number, new Set());
      const needs: readonly number[] = statements.filter((number) => {
        const interval = intervals[number];
        const approached: boolean = approachOf(staging.statements[number]!) !== null &&
          (interval !== undefined
            ? interval.start === second
            : statementInterval(staging, seconds, number).start === second);
        const free = movable(number);
        if (free.some(({ body, root, coordinates }) => (root && isFree(body)) ||
          coordinates.some((one) => approached || !stated(body, one)))) return true;
        // A carrier can have a base for every joint. The destination still
        // asks it to meet the flight at the ending grip, within its freedoms.
        const { statement, frames, to } = staging.statements[number]!;
        return statement.type === "relation" && seconds[to] === second &&
          statement.end?.speed === undefined && free.some(({ coordinates }) => coordinates.length > 0) &&
          frames.slice(0, 2).some((frame) =>
            frame.type === "fixed" && frame.body >= 0 && !staging.bodies[frame.body]!.fixed &&
            holdsPlace(staging, frame.body, number) &&
            reads.bodies[frame.body]!.root.some((goal) => {
              const wish = staging.statements[goal]!;
              return wish.statement.type === "goal" && wish.statement.aim.type === "frame" &&
                seconds[wish.from]! > second;
            }));
      });
      if (needs.length === 0) return [];
      const open: ITarget["open"] = openTied(staging, uniteUnknowns(active.flatMap(movable)), isDecided).filter(
        ({ root, coordinates }) => root || coordinates.length > 0,
      );
      const roots: ITarget["roots"] = open.flatMap(({ body, root }) => (root && isFree(body) ? [body] : []));
      return [{ second, statements: needs, open, roots }];
    });
}

/** Whether a statement lets a coordinate run at a rate. */
function isRun({ statement }: IAutoMovieResolvedStatement): boolean {
  return statement.type === "path" && statement.course.type === "rate";
}

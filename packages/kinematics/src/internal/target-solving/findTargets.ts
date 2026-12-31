import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { holdsPlace } from "../contact-resting/holdsPlace";
import { isRolled } from "../contact-resting/isRolled";
import { placesRootAlone } from "../contact-resting/placesRootAlone";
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
import { prepareTargetTimes } from "./prepareTargetTimes";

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
 * @param times The sweep of this clock, for whoever asks for several steps. Absent, it is made here.
 */
export function findTargets(
  timed: ITimed,
  step: number,
  times: prepareTargetTimes.ITimes = prepareTargetTimes(timed),
): readonly ITarget[] {
  const { activity, rows } = times;
  const { staging, reads, schedule, steps } = timed;
  const { seconds } = schedule;
  const { stretches } = steps[step]!;
  const sections: readonly IRootSection[] = rootSections(timed, true);
  const isNow = (body: number, second: number): boolean => {
    const begin: number = seconds[staging.bodies[body]!.from]!;
    return stretches.some((one) => {
      const from: number = seconds[one.from]!;
      return one.body === body && (from < second || (from === second && second === begin)) && second <= seconds[one.to]!;
    });
  };

  // Outside of its own stretches a step opens nothing, so nothing there needs a pose of it.
  return rows
    .filter(({ second }) => stretches.some(({ from, to }) => seconds[from]! <= second && second <= seconds[to]!))
    .flatMap(({ second, statements, held, active, bases }): readonly ITarget[] => {
      const stated: IStated = statedBy(staging, bases);
      const freed: ReturnType<typeof freedBy> = freedBy(staging, bases);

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
                    other !== number && held.includes(other) && holdsPlace(staging, body, other)))),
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
        const approached: boolean = approachOf(staging.statements[number]!) !== null &&
          statementInterval(staging, seconds, number).start === second;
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

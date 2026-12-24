import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IRootSection } from "./IRootSection";
import type { IStated } from "./IStated";
import type { ITarget } from "./ITarget";
import type { ITimed } from "./ITimed";
import { activeAt } from "./activeAt";
import { basesAt } from "./basesAt";
import { freedBy } from "./freedBy";
import { isRated } from "./isRated";
import { isRolled } from "./isRolled";
import { keyedAt } from "./keyedAt";
import { listKeys } from "./listKeys";
import { rootSections } from "./rootSections";
import { statedBy } from "./statedBy";
import { statementInterval } from "./statementInterval";

/**
 * Find the seconds at which one step needs a pose that no base states.
 *
 * Such a second is the moment of a wish or of a key, or the begin or the end of a relation or
 * a path, when it reads a joint without a base there. A wish asks for a pose also when it reads a
 * root that nothing places. A relation or a path does not do so by the root alone, because
 * the mass places that root and the joints follow. A coordinate that runs at a rate arrives
 * nowhere, so its path asks for none.
 *
 * @param step Number of the step. A second that an earlier one has finished is not asked again.
 */
export function findTargets(timed: ITimed, step: number): readonly ITarget[] {
  const { staging, reads, schedule, steps } = timed;
  const { seconds } = schedule;
  const sections: readonly IRootSection[] = rootSections(timed, true);
  const isNow = (body: number, second: number): boolean => {
    const begin: number = seconds[staging.bodies[body]!.from]!;
    return steps[step]!.stretches.some((one) => {
      const from: number = seconds[one.from]!;
      return one.body === body && (from < second || (from === second && second === begin)) && second <= seconds[one.to]!;
    });
  };

  const asked: Map<number, number[]> = new Map();
  for (const [number, resolved] of staging.statements.entries()) {
    const { type } = resolved.statement;
    if (type !== "goal" && type !== "relation" && type !== "path" && type !== "keys") continue;
    if (isRun(resolved)) continue;
    const { start, end }: IAutoMovieMotionInterval = statementInterval(staging, seconds, number);
    const moments: readonly number[] =
      type === "keys"
        ? listKeys(resolved).map(({ moment }) => seconds[moment]!).filter((second) => !Number.isNaN(second))
        : [start, end];
    for (const second of new Set(moments)) asked.set(second, [...(asked.get(second) ?? []), number]);
  }

  return [...asked]
    .sort(([a], [b]) => a - b)
    .flatMap(([second, statements]): readonly ITarget[] => {
      const bases: readonly number[] = basesAt(staging, seconds, second);
      const stated: IStated = statedBy(staging, bases);
      const freed: ReturnType<typeof freedBy> = freedBy(staging, bases);
      const active: readonly number[] = [...activeAt(staging, seconds, second)];

      /** What gives a root its place just before the second, or at the first one of its body. */
      const giver = (body: number): IRootSection["by"] | null =>
        sections.find(({ body: other, interval: { start, end } }) => {
          const isFirst: boolean = start === seconds[staging.bodies[body]!.from]!;
          return other === body && (start < second || (isFirst && start === second)) && second <= end;
        })?.by ?? null;
      const isUnplaced = (body: number): boolean =>
        staging.bodies[body]!.start === null && second === seconds[staging.bodies[body]!.from]!;
      const isWished = (body: number): boolean =>
        active.some(
          (number) =>
            staging.statements[number]!.statement.type === "goal" &&
            reads.statements[number]!.may.some((one) => one.body === body && one.root),
        );
      const isFree = (body: number): boolean =>
        !staging.bodies[body]!.fixed && giver(body) === "rest" && (isWished(body) || isUnplaced(body));

      const movable = (number: number): readonly IAutoMovieResolvedPart.IUnknown[] =>
        isRun(staging.statements[number]!) ? [] : reads.statements[number]!.may.flatMap(({ body, root, coordinates }): readonly IAutoMovieResolvedPart.IUnknown[] => {
          if (!isNow(body, second)) return [];
          const { rig } = staging.bodies[body]!;
          const waits: ReadonlySet<number> = waitingAt(staging.statements[number]!, seconds, second);
          return [
            {
              body,
              // A body that a relation holds whole follows its holder, and the order has to know it.
              root: root && (typeof giver(body) === "number" || isFree(body)),
              coordinates: coordinates.filter(
                (one) =>
                  !waits.has(one) && !isRolled(timed, body, one, second) && !isRated(timed, body, one, second) &&
                  freed(body, one) && rig.coordinates[one]!.least < rig.coordinates[one]!.most,
              ),
            },
          ];
        });
      const needs: readonly number[] = statements.filter((number) =>
        movable(number).some(
          ({ body, root, coordinates }) => (root && isFree(body)) || coordinates.some((one) => !stated(body, one)),
        ),
      );
      if (needs.length === 0) return [];
      const open: ITarget["open"] = unite(active.flatMap(movable));
      const roots: ITarget["roots"] = open.flatMap(({ body, root }) => (root && isFree(body) ? [body] : []));
      return [{ second, statements: needs, open, roots }];
    });
}

/** Whether a statement lets a coordinate run at a rate. */
function isRun({ statement }: IAutoMovieResolvedStatement): boolean {
  return statement.type === "path" && statement.course.type === "rate";
}

/** Coordinates that a row of keys names and does not want at a second, so it moves none of them. */
function waitingAt(resolved: IAutoMovieResolvedStatement, seconds: Float64Array, second: number): ReadonlySet<number> {
  const wanted: ReturnType<typeof keyedAt> = keyedAt(resolved, seconds, second);
  return new Set(listKeys(resolved).flatMap(({ use }) => [...use.coordinates].filter((one) => !wanted.has(one))));
}

/** One entry for each body with everything that any entry names, in rising order. */
function unite(unknowns: readonly IAutoMovieResolvedPart.IUnknown[]): readonly IAutoMovieResolvedPart.IUnknown[] {
  const roots: Set<number> = new Set();
  const all: Map<number, Set<number>> = new Map();
  for (const { body, root, coordinates } of unknowns) {
    if (root) roots.add(body);
    const own: Set<number> = all.get(body) ?? new Set();
    all.set(body, own);
    for (const coordinate of coordinates) own.add(coordinate);
  }
  return [...all]
    .map(([body, own]): IAutoMovieResolvedPart.IUnknown => ({
      body,
      root: roots.has(body),
      coordinates: Int32Array.from(own).sort(),
    }))
    .filter(({ root, coordinates }) => root || coordinates.length > 0)
    .sort((a, b) => a.body - b.body);
}

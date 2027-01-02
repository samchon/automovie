import type { IAutoMovieMotionInterval, IAutoMovieResolvedStatement } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { placedRoot } from "./placedRoot";
import { statementInterval } from "./statementInterval";

/** Read the same base and path permissions for planning, solving and joining. */
export function placedByDeclarations(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  add: (body: number, coordinate: number | null, interval: IAutoMovieMotionInterval) => void,
  bodies?: ReadonlySet<number>,
): void {
  const bases: IBaseRights[] = [];
  for (const [number, one] of staging.statements.entries()) {
    const { statement } = one;
    if (statement.type !== "base" && statement.type !== "path") continue;
    const interval: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule,
    );
    if (interval === null) continue;
    if (statement.type === "path" && statement.course.type === "rate") {
      // listRates writes the first use only, and a rate without any
      // scheduled key writes nothing. Other uses can belong to the pace.
      if (interval.start >= interval.end) continue;
      const { rate } = statement.course;
      if (typeof rate !== "number" && !one.moments.subarray(2, 2 + rate.keys.length)
        .some((moment) => schedule.seconds[moment]! < Infinity)) continue;
      const use = one.coordinates[0]!;
      for (const part of use.coordinates) add(use.body, part, interval);
    } else {
      const root = placedRoot(one, schedule.seconds, interval.start);
      if (root !== null) add(root, null, interval);
      if (statement.type === "base" && (!bodies || bodies.has(one.bodies[0]!)))
        bases.push(readRights(number, one, interval));
    }
  }
  bases.sort((a, b) => a.interval.start - b.interval.start);
  const allowingByBodyPart: Map<number, Map<number, IBaseRights[]>> = new Map();
  for (let i: number = 0; i < bases.length; ++i) {
    const other: IBaseRights = bases[i]!;
    let byPart: Map<number, IBaseRights[]> | undefined =
      allowingByBodyPart.get(other.body);
    if (byPart === undefined) {
      byPart = new Map();
      allowingByBodyPart.set(other.body, byPart);
    }
    for (const part of other.states) {
      if (other.lets !== null && !other.lets.has(part)) continue;
      let list: IBaseRights[] | undefined = byPart.get(part);
      if (list === undefined) {
        list = [];
        byPart.set(part, list);
      }
      list.push(other);
    }
  }
  for (const { number, body, interval, lets } of bases) {
    if (lets === null) continue;
    const byPart: Map<number, IBaseRights[]> | undefined =
      allowingByBodyPart.get(body);
    const coordCount: number = staging.bodies[body]!.rig.coordinates.length;
    for (let part: number = 0; part < coordCount; ++part) {
      if (lets.has(part)) continue;
      const candidates: readonly IBaseRights[] | undefined = byPart?.get(part);
      // At a single pose both ends count. Subtracting a longer interval
      // here would put the start of the remaining exclusion after its end.
      if (interval.start === interval.end) {
        let covered: boolean = false;
        if (candidates !== undefined) {
          for (let i: number = 0; i < candidates.length; ++i) {
            const other: IBaseRights = candidates[i]!;
            if (other.interval.start > interval.start) break;
            if (other.number !== number && interval.start <= other.interval.end) {
              covered = true;
              break;
            }
          }
        }
        if (!covered) add(body, part, interval);
        continue;
      }
      let start = interval.start;
      if (candidates !== undefined) {
        for (let i: number = 0; i < candidates.length; ++i) {
          const other: IBaseRights = candidates[i]!;
          if (other.interval.start >= interval.end) break;
          if (
            other.number === number ||
            other.interval.end <= start ||
            other.interval.start === other.interval.end
          )
            continue;
          if (start < other.interval.start)
            add(body, part, { start, end: other.interval.start });
          start = other.interval.end;
          if (start >= interval.end) break;
        }
      }
      if (start < interval.end)
        add(body, part, { start, end: interval.end });
    }
  }
}

/** A base that counts, with the coordinates that it states and those that it lets go. */
interface IBaseRights {
  readonly number: number;
  readonly body: number;
  readonly interval: IAutoMovieMotionInterval;
  readonly states: ReadonlySet<number>;
  readonly lets: ReadonlySet<number> | null;
}

/** Its coordinates stand in the order of its fields: those of the keys, then those of the correction. */
function readRights(
  number: number,
  { statement, coordinates, bodies }: IAutoMovieResolvedStatement,
  interval: IAutoMovieMotionInterval,
): IBaseRights {
  const { keys, correction } = statement as Extract<IAutoMovieResolvedStatement["statement"], { readonly type: "base" }>;
  const count: number = keys.reduce(
    (sum: number, { values }): number => sum + values.length,
    0,
  );
  const parts = (from: number, to: number): ReadonlySet<number> =>
    new Set(
      coordinates.slice(from, to).flatMap((use): number[] =>
        Array.from(use.coordinates),
      ),
    );
  return {
    number,
    body: bodies[0]!,
    interval,
    states: parts(0, count),
    lets: correction?.by === undefined
      ? null
      : parts(count, count + correction.by.length),
  };
}

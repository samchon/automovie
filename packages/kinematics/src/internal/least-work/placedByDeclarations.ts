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
      const root = placedRoot(one);
      if (root !== null) add(root, null, interval);
      if (statement.type === "base" && (!bodies || bodies.has(one.bodies[0]!)))
        bases.push(readRights(number, one, interval));
    }
  }
  bases.sort((a, b) => a.interval.start - b.interval.start);
  for (const { number, body, interval, lets } of bases) {
    if (lets === null) continue;
    for (const part of staging.bodies[body]!.rig.coordinates.keys()) {
      if (lets.has(part)) continue;
      // A second base can give this coordinate back only while it
      // actually states it. Keep the rest of the original exclusion.
      const allows = (other: IBaseRights): boolean =>
        other.number !== number && other.body === body && other.states.has(part) &&
        (other.lets === null || other.lets.has(part));
      // At a single pose both ends count. Subtracting a longer interval
      // here would put the start of the remaining exclusion after its end.
      if (interval.start === interval.end) {
        if (!bases.some((other) => other.interval.start <= interval.start &&
          interval.start <= other.interval.end && allows(other)))
          add(body, part, interval);
        continue;
      }
      let start = interval.start;
      for (const other of bases) {
        if (other.interval.start >= interval.end) break;
        if (other.interval.end <= start || other.interval.start === other.interval.end ||
          !allows(other)) continue;
        if (start < other.interval.start) add(body, part, { start, end: other.interval.start });
        start = other.interval.end;
        if (start >= interval.end) break;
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

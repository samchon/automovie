import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { holdOf } from "../contact-resting/holdOf";
import type { IPlacedUnknown } from "./IPlacedUnknown";
import { placedRoot } from "./placedRoot";
import { statementInterval } from "./statementInterval";

/**
 * List every root and coordinate that the declarations decide, so that no correction moves it.
 *
 * A root is decided on a fixed body, by a base that states it, by a path of a frame on its
 * link, and by a relation that gives its own link the whole place. The movement of its mass decides
 * it too, but only a movement tells when there is one. A contact at the end of open joints decides no
 * root. A coordinate is decided when
 * its bounds are equal, while it is locked, while a path gives its rate, and while a base
 * does not let it go. A base lets go what its correction names, or all without a list, and
 * its stated root only where the correction says so.
 *
 * @param roots Number of the root of each body.
 * @param held What holds each body in each phase.
 */
export function placedUnknowns(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  roots: Int32Array,
  held: IAutoMovieStagingResult<readonly AutoMovieKinematicsHolderReading.IHeld[]>,
): IAutoMovieStagingResult<readonly IPlacedUnknown[]> {
  const always: IAutoMovieMotionInterval = { start: -Infinity, end: Infinity };
  const placed: IPlacedUnknown[] = [];
  const add = (
    unknown: number,
    interval: IAutoMovieMotionInterval,
    holder?: number,
  ): void => {
    placed.push(
      holder === undefined
        ? { unknown, interval }
        : { unknown, interval, holder },
    );
  };
  const coordinate = (body: number, number: number): number => roots[body]! + 1 + number;
  for (const [body, { fixed, rig }] of staging.bodies.entries()) {
    if (fixed) add(roots[body]!, always);
    for (const [number, { least, most }] of rig.coordinates.entries())
      if (least === most) add(coordinate(body, number), always);
  }

  for (const one of staging.statements) {
    const { statement } = one;
    if (statement.type !== "lock" || statement.while !== undefined) continue;
    const interval = statementInterval(one, schedule);
    if (interval === null) continue;
    for (const use of one.coordinates.slice(0, statement.coordinates.length))
      for (const part of use.coordinates)
        add(coordinate(use.body, part), interval);
  }
  placedByDeclarations({ staging, schedule }, (body, part, interval) =>
    add(part === null ? roots[body]! : coordinate(body, part), interval));

  if (!held.success) return held;
  for (const { body, phase, holder } of held.value) {
    if (holder < 0 || !holdsWholePlace(staging, holder)) continue;
    const own: IAutoMovieResolvedFrame | undefined = staging.statements[holder]!.frames
      .slice(0, 2)
      .find((frame: IAutoMovieResolvedFrame): boolean => frame.type === "fixed" && frame.body === body);
    const stiff: boolean = staging.bodies[body]!.rig.coordinates.every(
      ({ least, most }): boolean => least === most,
    );
    if (stiff || (own?.type === "fixed" && own.link === 0))
      add(roots[body]!, schedule.phases[phase]!.interval, holder);
  }
  return { success: true, value: placed };
}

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
    if (statement.type === "path" && statement.course.type === "rate")
      for (const use of one.coordinates)
        for (const part of use.coordinates)
          add(use.body, part, interval);
    else {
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
      let start = interval.start;
      for (const other of bases) {
        if (other.interval.start >= interval.end) break;
        if (other.number === number || other.body !== body || other.interval.end <= start ||
          !other.states.has(part) || (other.lets && !other.lets.has(part))) continue;
        if (start < other.interval.start) add(body, part, { start, end: other.interval.start });
        start = other.interval.end;
        if (start >= interval.end) break;
      }
      if (start < interval.end || interval.start === interval.end)
        add(body, part, { start, end: interval.end });
    }
  }
}

/** Whether a relation holds all six directions so it decides a root's whole place. */
function holdsWholePlace(
  staging: AutoMovieKinematicsBaseChecking.IProps["staging"],
  relation: number,
): boolean {
  const { statement } = staging.statements[relation]!;
  if (
    statement.type !== "relation" ||
    (statement.meet !== "frames" && statement.meet !== "surfaces")
  )
    return false;
  const hold: ReturnType<typeof holdOf> = holdOf(staging, relation);
  return Reading.DIRECTION_NAMES.every((name) => {
    const direction = hold[name];
    return (
      direction === undefined ||
      direction.type === "held" ||
      direction.type === "kept"
    );
  });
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

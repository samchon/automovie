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
  const coordinate = (body: number, number: number): number => roots[body]! +
    1 +
    number;
  for (const [body, { fixed, rig }] of staging.bodies.entries()) {
    if (fixed) add(roots[body]!, always);
    for (const [number, { least, most }] of rig.coordinates.entries())
      if (
      least ===
      most
    )
      add(coordinate(body, number), always);
  }

  const bases: IBaseRights[] = [];
  for (const [number, one] of staging.statements.entries()) {
    const interval: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule,
    );
    if (interval === null) continue;
    const { statement } = one;
    if (
      statement.type === "lock" ||
      (statement.type === "path" &&
      statement.course.type === "rate")
    )
      for (const use of one.coordinates)
        for (const part of use.coordinates)
        add(coordinate(use.body, part), interval);
    else if (statement.type === "path") {
      const led: IAutoMovieResolvedFrame = one.frames[0]!;
      if (
        led.type === "fixed" &&
        led.body >= 0 &&
        led.link === 0 &&
        statement.course.type !== "rate" &&
        statement.course.attitude.type !== "free"
      )
        add(roots[led.body]!, interval);
    } else if (statement.type === "base") {
      const base: IBaseRights = readRights(number, one, interval);
      bases.push(base);
      if (
        statement.correction?.root === false ||
        (statement.root !== undefined &&
        statement.correction?.root !== true)
      )
        add(roots[base.body]!, interval);
    }
  }
  for (const { number, body, interval, lets } of bases) {
    if (lets === null) continue;
    for (const part of staging.bodies[body]!.rig.coordinates.keys()) {
      const other: boolean = bases.some(
        (one: IBaseRights): boolean =>
          one.number !== number && one.body === body && one.interval.start < interval.end && interval.start < one.interval.end &&
          one.states.has(part) && (one.lets === null || one.lets.has(part)),
      );
      if (!lets.has(part) && !other) add(coordinate(body, part), interval);
    }
  }

  if (!held.success) return held;
  for (const { body, phase, holder } of held.value) {
    if (holder < 0 || !holdsWholePlace(staging, holder)) continue;
    const own: IAutoMovieResolvedFrame | undefined = staging.statements[holder]!.frames
      .slice(0, 2)
      .find((frame: IAutoMovieResolvedFrame): boolean => frame.type === "fixed" && frame.body === body);
    const stiff: boolean = staging.bodies[body]!.rig.coordinates.every(
      ({ least, most }): boolean => least === most,
    );
    if (stiff || (own?.type === "fixed" &&
      own.link === 0))
      add(roots[body]!, schedule.phases[phase]!.interval, holder);
  }
  return { success: true, value: placed };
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

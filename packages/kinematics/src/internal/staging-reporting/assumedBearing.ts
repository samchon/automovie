import type {
  IAutoMovieDirections,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAssumedBearing,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { frameParts } from "../motion-measuring/frameParts";
import { walkBounds } from "../motion-measuring/walkBounds";
import type { IStatementTime } from "./IStatementTime";
import { askedTime } from "./askedTime";
import { statementsAt } from "./statementsAt";

const DIRECTIONS: readonly (keyof IAutoMovieDirections)[] = [
  "x",
  "y",
  "z",
  "turnX",
  "turnY",
  "turnZ",
];

/**
 * Tell what bears a body when a goal is met or a relation begins, where nobody stated it.
 *
 * Only a body counts whose rig names ends that can bear it, whose root is not fixed, and which the
 * statement moves. An end is stated when a relation holds it at that second by more than what it
 * was before. That end of which the statement itself speaks is no question.
 */
export function assumedBearing(
  context: IMeasureContext,
  number: number,
  reads: IAutoMovieResolvedReads,
): readonly IAutoMovieStagingAssumedBearing[] {
  const { schedule: { seconds }, staging } = context;
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { type } = resolved.statement;
  if (type !== "goal" && type !== "relation") return [];
  const time = askedTime(context, resolved);
  if (typeof time === "string") return [];
  const second: number = time.interval.start;
  const holding: readonly IStatementTime[] = statementsAt(context, second);
  const moved: ReadonlySet<number> = new Set(
    reads.statements[number]!.may.map(({ body }) => body),
  );
  return [...moved].sort((a, b) => a - b).flatMap((body) => {
    const { fixed, id, rig } = staging.bodies[body]!;
    const bearing: readonly number[] = [...new Set(rig.carriers.flatMap((
      { ends },
    ) => [...ends]))].sort(
      (a, b) => a - b,
    );
    if (fixed || bearing.length === 0) return [];
    const isOpen = (end: number): boolean => {
      const { site } = rig.ends[end]!;
      const names = (one: IAutoMovieResolvedStatement): boolean =>
        one.frames.flatMap(frameParts).some(
          (part) => part.type !== "derived" && part.body === body && part.site === site,
        );
      return !names(resolved) && !holding.some((one) => one.resolved.statement.type === "relation" && names(one.resolved) && !isKept(one, seconds));
    };
    const ends: readonly string[] = bearing.filter(isOpen).map(
      (end) => rig.rig.ends![end]!.id,
    );
    const root: boolean = !holding.some((one) => statesRoot(one.resolved, body));
    return ends.length === 0 && !root
      ? []
      : [{ type: "bearing", body: id, ends, root }];
  });
}

/** Whether a relation only keeps, in some direction, what was there before it began. */
function isKept(
  { interval, resolved }: IStatementTime,
  seconds: Float64Array,
): boolean {
  if (resolved.statement.type !== "relation") return false;
  const walk: StatementWalk = new StatementWalk(resolved);
  walk.window();
  let isBefore: boolean = false;
  for (const direction of DIRECTIONS) {
    const stated = resolved.statement.hold?.[direction];
    if (stated?.type === "bounded") walkBounds(walk, seconds, stated);
    else if (stated?.type === "held")
      walkBounds(walk, seconds, { least: stated.value });
    else if (stated?.type === "kept")
      isBefore = seconds[walk.moment()]! < interval.start || isBefore;
    else if (stated?.type === "rested" && stated.at !== undefined)
      walk.moment();
  }
  return isBefore;
}

/** Whether a statement places the root of a body. */
function statesRoot(
  { bodies, frames, statement }: IAutoMovieResolvedStatement,
  body: number,
): boolean {
  if (statement.type === "base")
    return statement.root !== undefined &&
    bodies[0] === body;
  if (
    statement.type !== "goal" &&
    statement.type !== "relation" &&
    statement.type !== "path"
  )
    return false;
  return frames.flatMap(frameParts).some(
    (part) => part.type === "fixed" && part.body === body && part.link === 0,
  );
}

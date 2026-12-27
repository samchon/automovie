import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAssumedBearing,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { frameParts } from "../motion-measuring/frameParts";
import type { IStatementTime } from "./IStatementTime";
import type { askedTime } from "./askedTime";
import { keptSeconds } from "./keptSeconds";
import type { prepareStatementsAt } from "./prepareStatementsAt";

/**
 * Tell what bears a body when a goal is met or a relation begins, where nobody stated it.
 *
 * Only a body counts whose rig names ends that can bear it, whose root is not fixed, and which the
 * statement moves. An end is stated when a relation holds it at that second by more than what it
 * was before. That end of which the statement itself speaks is no question.
 */
export function assumedBearing(
  context: Pick<IMeasureContext, "schedule" | "staging">,
  number: number,
  reads: IAutoMovieResolvedReads,
  time: ReturnType<typeof askedTime>,
  statementsAt: ReturnType<typeof prepareStatementsAt>,
): readonly IAutoMovieStagingAssumedBearing[] {
  const { schedule: { seconds }, staging } = context;
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { type } = resolved.statement;
  if ((type !== "goal" &&
    type !== "relation") || typeof time === "string")
    return [];
  const holding: readonly IStatementTime[] = statementsAt(time.interval.start);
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
      return !names(resolved) && !holding.some((one) => one.resolved.statement.type === "relation" && names(one.resolved) && !isKept(one, seconds, time.interval.start));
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

/** Whether a relation only keeps, in some direction, a position read before the question. */
function isKept(
  { resolved }: IStatementTime,
  seconds: Float64Array,
  at: number,
): boolean {
  // A rested direction is chosen by the solve. Count it as present, never as an earlier reading.
  return keptSeconds(resolved, seconds, at).some((second) => second < at);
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

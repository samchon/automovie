import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAssumedBearing,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { frameParts } from "../motion-measuring/frameParts";
import type { askedTime } from "./askedTime";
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
  const { staging } = context;
  const resolved: IAutoMovieResolvedStatement = staging.statements[number]!;
  const { type } = resolved.statement;
  if ((type !== "goal" &&
    type !== "relation") || typeof time === "string")
    return [];
  const at: number = time.interval.start;
  let parts: ReturnType<typeof frameParts> | undefined;
  const moved: ReadonlySet<number> = new Set(
    reads.statements[number]!.may.map(({ body }) => body),
  );
  return [...moved].sort((a, b) => a - b).flatMap((body) => {
    const { fixed, id, rig } = staging.bodies[body]!;
    if (fixed) return [];
    const bearing: readonly number[] = statementsAt.bearingEnds(body);
    if (bearing.length === 0) return [];
    const isOpen = (end: number): boolean => {
      const { site } = rig.ends[end]!;
      parts ??= resolved.frames.flatMap(frameParts);
      return !parts.some(
        (part) => part.type !== "derived" && part.body === body && part.site === site,
      ) && !statementsAt.statesSite(body, site, at);
    };
    const ends: readonly string[] = bearing.filter(isOpen).map(
      (end) => rig.rig.ends![end]!.id,
    );
    const root: boolean = !statementsAt.statesRoot(body, at);
    return ends.length === 0 && !root
      ? []
      : [{ type: "bearing", body: id, ends, root }];
  });
}

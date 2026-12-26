import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "./IMeasureContext";
import { frameParts } from "./frameParts";
import { nameStatement } from "./nameStatement";

/**
 * The name of something that pushes one of some bodies from outside within an interval, or
 * `null` when nothing does.
 *
 * No force of an influence stands in a motion, so a question about forces is open where one
 * acts. A push at a single moment has no time in which it acts.
 *
 * @param interval Seconds. Equal ends ask for one of them.
 */
export function actingInfluence(
  context: IMeasureContext,
  bodies: Iterable<number>,
  { start, end }: IAutoMovieMotionInterval,
): string | null {
  if (context.influences !== undefined) {
    if (context.influences.length === 0) return null;
    for (const one of context.influences) {
      const meets: boolean = start === end
        ? one.during.start <= start && one.during.end >= start
        : one.during.start < end && one.during.end > start;
      if (!meets) continue;
      for (const body of bodies)
        if (one.bodies.has(body)) return one.name;
    }
    return null;
  }
  const group: ReadonlySet<number> = new Set(bodies);
  const acts = (one: IAutoMovieResolvedStatement): boolean => {
    if (one.statement.type !== "influence") return false;
    const during: IAutoMovieMotionInterval | null = statementInterval(
      one,
      context.schedule,
    );
    if (!during || during.start === during.end) return false;
    const meets: boolean = start === end
      ? during.start <= start && during.end >= start
      : during.start < end && during.end > start;
    if (!meets) return false;
    return (
      one.bodies.some((body) => group.has(body)) ||
      one.sets.some(({ parts }) => parts.some(({ body }) => group.has(body))) ||
      one.frames.flatMap(frameParts).some((part) => part.type !== "derived" && group.has(part.body))
    );
  };
  const found: IAutoMovieResolvedStatement | undefined = context.staging.statements.find(
    acts,
  );
  return found ? `force of ${nameStatement(found.address)}` : null;
}

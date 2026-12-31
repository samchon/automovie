import type { IAutoMovieResolvedBody } from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";

type Plan = Pick<ITimed, "staging" | "schedule">;
type Fittings = IAutoMovieResolvedBody["fittings"];

/**
 * Compare supports in declaration order, since the first overlapping one wins.
 * A closure in progress still reads its original start, even before a cut.
 */
export function sameFittings(one: Plan, a: Fittings, other: Plan, b: Fittings): boolean {
  if (!a?.length) return !b?.length;
  if (!b || a.length !== b.length) return false;
  return a.every((fit, i) => {
    const now = b[i]!;
    return fit.part === now.part && fit.layer === now.layer &&
      one.staging.bodies[fit.carrier]!.id === other.staging.bodies[now.carrier]!.id &&
      Object.is(fit.closes ?? 0, now.closes ?? 0) &&
      Object.is(one.schedule.seconds[fit.from], other.schedule.seconds[now.from]) &&
      Object.is(one.schedule.seconds[fit.to], other.schedule.seconds[now.to]);
  });
}

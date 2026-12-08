import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolveContactEvents,
  IAutoMovieResolveContactEventsContinuousInvalidTime,
} from "@automovie/interface";

import type { AutoMovieEngineMotionBound } from "../../geometry/AutoMovieEngineMotionBound";
import type { IContinuousContactActiveWindow } from "./IContinuousContactActiveWindow";

/** Reduce the earliest nonclear result per pair to one batch decision. */
export function readContinuousContactPairs(
  activity: readonly IContinuousContactActiveWindow[],
  pairs: readonly (AutoMovieEngineMotionBound.IImpact | "coverage" | "pair")[],
  start: number,
  end: number,
  terminal: boolean,
  maximumBracket?: number,
):
  | IAutoMovieResolveContactEvents.IContinuousResult
  | IAutoMovieResolveContactEventsContinuousInvalidTime {
  const hits: IAutoMovieResolveContactEvents.IContinuousHit[] = [];
  const issues: IAutoMovieResolveContactEvents.IContinuousIssue[] = [];
  const finished: boolean[] = [];
  // Use a proved upper time to prune strictly later starts. Bullet's closest
  // convex callback uses the hit fraction. An enclosure and possible ties
  // require keeping equality here.
  // https://github.com/bulletphysics/bullet3/blob/d3afe76132fc76b0f9b2359cbaef47a3766e7fbb/src/BulletCollision/CollisionDispatch/btCollisionWorld.h#L331
  let deadline: number = Infinity;
  for (const active of activity) {
    if (active.start >= end || active.start > deadline) break;
    const slot: number = active.slot;
    if (finished[slot] || (terminal ? active.end < start : active.end <= start))
      continue;

    const window: IAutoMovieMotionInterval = terminal
      ? { start, end }
      : {
          start: Math.max(start, active.start),
          end: Math.min(end, active.end),
        };
    const impact: (typeof pairs)[number] = pairs[slot]!;
    if (typeof impact === "string") {
      issues.push({ pair: slot, window, reason: impact });
      finished[slot] = true;
      continue;
    }
    const result:
      | IAutoMovieResolveContactEvents.IContinuousResult
      | IAutoMovieResolveContactEventsContinuousInvalidTime = terminal
        ? impact.terminal(start)
        : impact.first(window, maximumBracket);
    if (result.type === "clear") continue;
    if (result.type === "times") return result;
    finished[slot] = true;
    if (result.type === "hits")
      for (const hit of result.hits) {
        deadline = Math.min(deadline, hit.bracket.end);
        hits.push({ ...hit, pair: slot });
      }
    else
      for (const issue of result.issues) issues.push({ ...issue, pair: slot });
  }

  const earliest: IAutoMovieResolveContactEvents.IContinuousHit[] = hits.filter(
    (hit: IAutoMovieResolveContactEvents.IContinuousHit): boolean =>
      hit.bracket.start <= deadline,
  );
  const pending: IAutoMovieResolveContactEvents.IContinuousIssue[] =
    issues.filter(
      (issue: IAutoMovieResolveContactEvents.IContinuousIssue): boolean =>
        issue.window.start <= deadline,
    );
  if (
    earliest.length > 1 &&
    earliest.some(
      (hit: IAutoMovieResolveContactEvents.IContinuousHit): boolean =>
        hit.bracket.start !== deadline || hit.bracket.end !== deadline,
    )
  )
    for (const hit of earliest)
      pending.push({ pair: hit.pair, window: hit.bracket, reason: "ordering" });
  if (pending.length !== 0) {
    pending.sort(
      (
        a: IAutoMovieResolveContactEvents.IContinuousIssue,
        b: IAutoMovieResolveContactEvents.IContinuousIssue,
      ): number => a.window.start - b.window.start || a.pair - b.pair,
    );
    return { success: false, type: "unresolved", issues: pending };
  }
  if (earliest.length === 0) return { success: true, type: "clear" };
  earliest.sort(
    (
      a: IAutoMovieResolveContactEvents.IContinuousHit,
      b: IAutoMovieResolveContactEvents.IContinuousHit,
    ): number => a.pair - b.pair,
  );
  return {
    success: true,
    type: "hits",
    time: earliest[0]!.time,
    hits: earliest,
  };
}

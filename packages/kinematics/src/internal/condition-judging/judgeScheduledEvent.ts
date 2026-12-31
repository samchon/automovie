import type {
  IAutoMovieJudgement,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { listLeaves } from "../motion-measuring/listLeaves";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import { activeTimes } from "./activeTimes";
import { afterTimes } from "./afterTimes";
import { judgeLeaves } from "./judgeLeaves";
import { judgeTimes } from "./judgeTimes";

/**
 * Judge an event on the resolved clock without writing a draft. The caller
 * bounds the interval to that clock and asks from the right. A predicate
 * that reads even one frame goes through the ordinary movement reader.
 */
export function judgeScheduledEvent(
  timed: Pick<IMeasureContext, "schedule" | "staging">,
  event: IAutoMovieResolvedStatement,
  interval: IAutoMovieMotionInterval,
): IAutoMovieJudgement | null {
  const { statement } = event;
  if (statement.type !== "instant" || statement.at?.type !== "event") return null;
  const { that } = statement.at;
  // Reject mixed predicates before resolving any measures. Their motion
  // reader owns the one resolution, including references under negations.
  const pending = [that];
  while (pending.length) {
    const node = pending.pop()!;
    if (node.type === "within" || node.type === "taken") return null;
    if (node.type === "not") pending.push(node.of);
    else if (node.type === "all" || node.type === "any")
      for (const child of node.of) pending.push(child);
  }
  const { predicate } = resolveMeasures(event, timed.schedule.seconds);
  if (!predicate) return null;
  const leaves: IJudgedLeaf[] = [];
  for (const leaf of listLeaves(predicate)) {
    if (leaf.type !== "active" && leaf.type !== "after") return null;
    const times = leaf.type === "active"
      ? activeTimes(timed, leaf.statement)
      : afterTimes(timed, leaf.moment);
    leaves.push(judgeTimes(times, leaf.holds, "right"));
  }
  return judgeLeaves({ predicate, interval, first: true, leaves, time: timed.staging.staging.tolerance.time });
}

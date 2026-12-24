import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IPreparedTrace } from "./IPreparedTrace";
import type { TraceEntry } from "./TraceEntry";
import { prepareTracePath } from "./prepareTracePath";
import { prepareTraceTrack } from "./prepareTraceTrack";

export { traceSites } from "./traceSites";

export function prepareTrace(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  entered: TraceEntry = context.base,
): Result<IPreparedTrace, Finding, null> {
  const arms: IGoalTrack[] = [];
  const consumed: Set<IHumanAction.Part> = new Set();
  for (const { row, parts } of snapshot.timing.humans ?? []) {
    if (!context.actors.has(row.performer)) continue;
    context.visit?.(row);
    for (const part of parts) {
      if (part.type !== "traceAlong") continue;
      consumed.add(part);
      const path = prepareTracePath(row, part.props);
      if (!path.success) return path;
      if (path.value.start > row.interval.end) continue;
      const track = prepareTraceTrack(
        context,
        row,
        part.props,
        path.value,
        entered,
      );
      if (!track.success) return track;
      arms.push(track.value);
    }
  }
  // Custody publishes the hand's grip. The tool tip is measured by the
  // fitted limb, not a second bearing of the hand on the receiving surface.
  return { success: true, value: { arms, contacts: [], consumed } };
}

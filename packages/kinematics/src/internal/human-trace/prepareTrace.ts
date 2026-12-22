import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import { traceSwipe } from "../hand-laws/traceSwipe";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IPreparedTrace } from "./IPreparedTrace";
import { prepareTraceTrack } from "./prepareTraceTrack";
import type { TraceEntry } from "./TraceEntry";

type Stroke = Extract<IHumanAction.Part, { type: "traceAlong" | "traceSwipe" }>;

/**
 * Prepare every path that a hand or a tool follows, in the order of the film.
 *
 * A stroke that follows another begins with the hand where that one leaves it.
 */
export function prepareTrace(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  entered: TraceEntry = context.base,
): Result<IPreparedTrace, Finding, null> {
  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  const consumed: Set<IHumanAction.Part> = new Set();
  const strokes: { row: Reader.IAction; part: Stroke; start: number }[] = [];
  for (const { row, parts } of snapshot.timing.humans ?? []) {
    if (!context.actors.has(row.performer)) continue;
    for (const part of parts) {
      const start: string | undefined = part.type === "traceAlong" ? part.props.start
        : part.type === "traceSwipe" ? part.props.travel?.[0] ?? "start" : undefined;
      if (part.type === "traceAlong" || part.type === "traceSwipe")
        strokes.push({ row, part, start: row.instants.find(({ name }) => name === start)?.filmSecond ?? row.entry });
    }
  }
  for (const { row, part } of strokes.sort((a, b) => a.start - b.start)) {
    consumed.add(part);
    const along = part.type === "traceAlong" ? { success: true as const, value: part.props } : traceSwipe(context, row, part.props);
    if (!along.success) return along;
    const track = prepareTraceTrack(context, row, along.value, entered, arms, part.type === "traceSwipe" ? "point" : undefined);
    if (!track.success) return track;
    if (!track.value) continue;
    arms.push(track.value.arm);
    contacts.push(...track.value.contacts);
  }
  return { success: true, value: { arms, contacts, consumed } };
}

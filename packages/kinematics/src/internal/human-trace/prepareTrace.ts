import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { traceSwipe } from "../hand-laws/traceSwipe";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRefusal } from "../performance/IRefusal";
import type { IStage } from "../performance/IStage";
import { refuseAction } from "../performance/refuseAction";
import type { IPreparedTrace } from "./IPreparedTrace";
import { prepareTraceTrack } from "./prepareTraceTrack";
import type { TraceEntry } from "./TraceEntry";

interface IStroke {
  readonly row: Reader.IAction;
  readonly part: Extract<IHumanAction.Part, { type: "traceAlong" | "traceSwipe" }>;
  readonly start: number;
}

/** The action whose stroke has no path, and why. */
interface IFault {
  readonly success: false;
  readonly row: Reader.IAction;
  readonly errors: readonly Finding[];
}

/**
 * Prepare every path that a hand or a tool follows, in the order of the film.
 *
 * A stroke that follows another begins with the hand where that one leaves it.
 * The strokes of a refused action are not played, so the others are prepared
 * again without them.
 */
export function prepareTrace(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  entered: TraceEntry = context.base,
): IStage<IPreparedTrace> {
  const refusals: IRefusal[] = [];
  let strokes: IStroke[] = [];
  for (const { row, parts } of snapshot.timing.humans ?? []) {
    if (!context.actors.has(row.performer)) continue;
    for (const part of parts) {
      const start: string | undefined = part.type === "traceAlong" ? part.props.start
        : part.type === "traceSwipe" ? part.props.travel?.[0] ?? "start" : undefined;
      if (part.type === "traceAlong" || part.type === "traceSwipe")
        strokes.push({ row, part, start: row.instants.find(({ name }) => name === start)?.filmSecond ?? row.entry });
    }
  }
  strokes.sort((a, b) => a.start - b.start);
  for (;;) {
    const pass = follow(strokes);
    if (pass.success) return { value: pass.value, refusals };
    refusals.push(refuseAction(pass.row, pass.errors));
    strokes = strokes.filter(({ row }) => row !== pass.row);
  }

  /** Prepare the strokes one after the other, up to the first that has no path. */
  function follow(list: readonly IStroke[]): { readonly success: true; readonly value: IPreparedTrace } | IFault {
    const arms: IGoalTrack[] = [];
    const contacts: Reader.IContact[] = [];
    const consumed: Set<IHumanAction.Part> = new Set();
    for (const { row, part } of list) {
      consumed.add(part);
      const along = part.type === "traceAlong" ? { success: true as const, value: part.props } : traceSwipe(context, row, part.props);
      if (!along.success) return { success: false, row, errors: along.errors };
      const track = prepareTraceTrack(context, row, along.value, entered, arms, part.type === "traceSwipe" ? "point" : undefined);
      if (!track.success) return { success: false, row, errors: track.errors };
      if (!track.value) continue;
      arms.push(track.value.arm);
      contacts.push(...track.value.contacts);
    }
    return { success: true, value: { arms, contacts, consumed } };
  }
}

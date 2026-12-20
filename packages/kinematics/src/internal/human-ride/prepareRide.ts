import { AutoMovieGeometryKeyframeSearch as Search } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRide, RideRoot } from "./IRide";
import { prepareRideSpan } from "./prepareRideSpan";

export { rideSites } from "./rideSites";

interface ISpan {
  readonly start: number;
  readonly end: number;
  readonly at: RideRoot;
}

export function prepareRide(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  prior: readonly Reader.IContact[] = [],
): Result<IRide, Finding, null> {
  const roots: Map<string, RideRoot> = new Map();
  const contacts: Reader.IContact[] = [];
  const arms: IGoalTrack[] = [];
  const consumed: Set<IHumanAction.Part> = new Set();
  const spans: Map<string, ISpan[]> = new Map();
  const rides = (snapshot.timing.humans ?? []).filter(({ row, parts }) =>
    context.actors.has(row.performer) && parts.some((part) =>
      part.type === "ride" || (part.type === "stand" && part.props.on !== undefined)))
    .sort((a, b) => a.row.interval.start - b.row.interval.start);
  const riders: Set<string> = new Set(rides.map(({ row }) => row.performer));
  const pending: Map<string, Reader.IContact[]> = new Map();
  const active: Map<string, Reader.IContact[]> = new Map();
  for (const item of prior) {
    if (!riders.has(item.performer)) continue;
    const list: Reader.IContact[] = pending.get(item.performer) ?? [];
    list.push(item);
    pending.set(item.performer, list);
  }
  for (const list of pending.values()) list.sort((a, b) => b.start - a.start);
  for (const action of rides) {
    const { row, parts } = action;
    const { performer, interval: { start, end } } = row;
    const list: ISpan[] = spans.get(performer) ?? [];
    const previous: ISpan | undefined = list.at(-1);
    if (!(start < end) || (previous && previous.end > start) || row.overlay !== null ||
        parts.some((part) => part.type === "support" || part.type === "travel" || part.type === "footwork"))
      return motionFailure("motion.ride", "conflict", row.action, "one positive carrying interval",
        "A ride must be the sole controller of the base.", [performer, row.action]);
    const instant: Reader.IInstant = { filmSecond: start, side: "right" };
    let owner = context.base(performer, instant);
    if (!owner) return motionFailure("motion.ride", "reference", performer, "a posed rider",
      "The entered body is unavailable.", [row.action]);
    if (previous?.end === start) {
      const entry = previous.at({ filmSecond: start, side: "left" });
      if (!entry.success) return entry;
      if (entry.value) owner = { ...owner, ...entry.value };
    }
    const queued = pending.get(performer);
    const candidates = active.get(performer) ?? [];
    while (queued?.length && queued.at(-1)!.start < start) candidates.push(queued.pop()!);
    const inherited = candidates.filter((item) => item.end >= start);
    const first: number = contacts.length;
    const result = prepareRideSpan(snapshot, context, action, owner, riders, inherited, contacts, arms, consumed);
    if (!result.success) return result;
    active.set(performer, [...inherited.filter((item) => item.end > start), ...contacts.slice(first)]);
    list.push({ start, end, at: result.value });
    spans.set(performer, list);
  }
  const terminal: number = context.terminal;
  for (const [id, list] of spans) {
    const after = Search.prepareFirstAfter(list.length, (i) => list[i]!.start);
    roots.set(id, (instant) => {
      const { filmSecond, side } = instant;
      const left: boolean = side === "left" || (side === undefined && filmSecond === terminal);
      let index: number = after(filmSecond) - 1;
      if (left && list[index]?.start === filmSecond) --index;
      const span: ISpan | undefined = list[index];
      if (!span || filmSecond > span.end || (!left && filmSecond === span.end))
        return { success: true, value: null };
      return span.at(left ? { filmSecond, side: "left" } : instant);
    });
  }
  return { success: true, value: { roots, arms, contacts, consumed } };
}

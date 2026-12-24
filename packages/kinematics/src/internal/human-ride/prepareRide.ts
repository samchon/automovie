import { AutoMovieGeometryKeyframeSearch as Search } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRide } from "./IRide";
import type { RideRoot } from "./RideRoot";
import { prepareRideSpan } from "./prepareRideSpan";

export { rideSites } from "./rideSites";

export function prepareRide(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  prior: readonly Reader.IContact[] = [],
  mounted?: ReadonlyMap<string, ReadonlySet<number>>,
  grips?: ReadonlyMap<string, ApplyGoals>,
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
    context.visit?.(row);
    const { performer, interval: { start, end } } = row;
    const list: ISpan[] = spans.get(performer) ?? [];
    const previous: ISpan | undefined = list.at(-1);
    if (!(start <
      end) || (previous &&
      previous.end > start) || row.overlay !== null ||
        parts.some((part) => part.type === "support" || part.type === "travel" || part.type === "footwork"))
      return motionFailure("motion.ride", "conflict", row.action, "one positive carrying interval",
        "A ride must be the sole controller of the base.", [performer, row.action]);
    const transferred = mounted?.get(performer)?.has(start);
    const instant: Reader.IInstant = {
      filmSecond: start,
      side: transferred ? "left" : "right",
    };
    const trip = parts.find((part) => part.type === "ride");
    // A dismount needs the carried pelvis and neutral sole sockets. Fitting
    // the outgoing handlebar grips against the uncarried spawn is circular.
    const carried = previous?.end === start && trip?.type === "ride" &&
      trip.props.transfer?.mode === "dismount" ? previous.seated : undefined;
    let owner = carried ?? context.base(performer, instant);
    if (!owner) return motionFailure("motion.ride", "reference", performer, "a posed rider",
      "The entered body is unavailable.", [row.action]);
    if (previous?.end === start) {
      const entry = previous.at({ filmSecond: start, side: "left" });
      if (!entry.success) return entry;
      if (entry.value) owner = { ...owner, ...entry.value };
    }
    let release: Reader.ISubject | undefined;
    if (carried && previous?.bars) {
      // Fit the incoming hands against the final steering frame only once,
      // after replacing the spawn placement with the carried root.
      const held = grips?.get(performer)?.(
        { filmSecond: start, side: "left" },
        { ...previous.bars, root: owner.root },
      );
      if (!held) return motionFailure("motion.ride", "reference", performer,
        "the final steering pose", "The releasing hands have no entry solve.", [row.action]);
      if (!held.success) return { ...held, value: null };
      release = held.value;
    }
    const queued = pending.get(performer);
    const candidates = active.get(performer) ?? [];
    while (queued?.length && queued.at(-1)!.start < start)
      candidates.push(queued.pop()!);
    const inherited = candidates.filter((item) => item.end >= start);
    if (trip?.type === "ride" && trip.props.posture === "astride")
      for (const side of ["left", "right"] as const) {
        const target = trip.props.feet?.[side];
        const plants = inherited.filter(
          (c) => c.kind === "plant" && c.part === side + "Foot",
        );
        const support = plants[0]?.support;
        if (!target || plants.length !== 1 || support?.kind !== "prop" ||
            support.subject !== target.entity || support.point !== target.site)
          return motionFailure("motion.ride", "contact", side, "one entered plant on the named peg",
            "The rider did not transfer this foot onto the carrier.", [performer, row.action, side]);
      }
    const first: number = contacts.length;
    const result = prepareRideSpan(
      snapshot,
      context,
      action,
      owner,
      riders,
      inherited,
      contacts,
      arms,
      consumed,
      previous?.end === start ? previous.mounted : undefined,
      release,
    );
    if (!result.success) return result;
    active.set(performer, [
      ...inherited.filter((item) => item.end > start),
      ...contacts.slice(first),
    ]);
    list.push({
      start,
      end,
      at: result.value,
      bars: context.handlebars?.get(row)?.seated,
      seated: trip?.type === "ride" && trip.props.posture === "seat" && !trip.props.transfer
        ? owner
        : undefined,
      mounted: trip?.type === "ride" && trip.props.transfer?.mode === "mount"
        ? trip.props
        : undefined,
    });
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

interface ISpan {
  readonly start: number;
  readonly end: number;
  readonly at: RideRoot;
  readonly seated?: Reader.ISubject;
  readonly bars?: Reader.ISubject;
  readonly mounted?: Extract<IHumanAction.Part, { type: "ride" }>["props"];
}

import {
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryKeyframeSearch as Search,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { DriveStation } from "../human-drive/DriveStation";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IRide } from "../human-ride/IRide";
import type { RideRoot } from "../human-ride/RideRoot";
import { rideMeets } from "../human-ride/rideMeets";
import { rideStation } from "../human-ride/rideStation";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { rigSite } from "../performance/retainedRigs";
import { isMount } from "./isMount";
import { mountWindows } from "./mountWindows";
import { prepareMountLeg } from "./prepareMountLeg";

export { isMount } from "./isMount";
export { mountSites } from "./mountSites";

export function prepareMount(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
  prior: readonly Reader.IContact[],
): Result<IMount, Finding, null> {
  const roots = new Map<string, RideRoot>();
  const arms: IGoalTrack[] = [];
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const consumed = new Set<IHumanAction.Part>();
  const spans = new Map<string, ISpan[]>();
  const actions = (snapshot.timing.humans ?? []).filter((action) =>
    context.actors.has(action.row.performer) && action.parts.some((part) => isMount(action, part)))
    .sort((a, b) => a.row.interval.start - b.row.interval.start);
  const riders = new Set(actions.map(({ row }) => row.performer));
  const entries = new Map<string, Map<number, Reader.IContact[]>>();
  for (const item of prior) {
    if (!riders.has(item.performer) || !(item.start < item.end)) continue;
    const times = entries.get(item.performer) ??
      new Map<number, Reader.IContact[]>();
    const list = times.get(item.end) ?? [];
    list.push(item);
    times.set(item.end, list);
    entries.set(item.performer, times);
  }
  for (const action of actions) {
    const { row, parts } = action;
    context.visit?.(row);
    const { performer, interval: { start, end } } = row;
    const fail = (kind: string, reason: string) => motionFailure(
      "motion.mount",
      kind,
      row.action,
      "one entered pelvis on an independently carried seat",
      reason,
      [performer, row.action, "seat"],
    );
    const list: ISpan[] = spans.get(performer) ?? [];
    const bases = parts.filter((part) => part.type === "support" || part.type === "travel" ||
      part.type === "ride" || part.type === "stand" || part.type === "footwork");
    const part = bases[0];
    if (
      bases.length !== 1 ||
      part?.type !== "support" ||
      (list.length &&
      list.at(-1)!.end > start)
    )
      return fail("conflict", "Another base controls this rider during the transfer.");
    const plan = mountWindows(row, part);
    if (!plan.success) return plan;
    const { seat, legs } = plan.value;
    const entered = entries.get(performer)?.get(start) ?? [];
    const seats = entered.filter((item) => item.part === "seat");
    const held = seats[0];
    if (seats.length !== 1 || !held || held.kind !== "seat" || held.support.kind !== "prop" ||
        held.support.subject !== seat.entity || held.support.point !== seat.site)
      return fail("contact", "The prior action did not seat the pelvis on the requested site.");
    const rig = context.rigs.get(performer);
    const owner = context.base(performer, { filmSecond: start, side: "left" });
    const local = rig && owner?.bones && rigSite(rig, owner.bones, "seat");
    const station = !riders.has(seat.entity!) &&
      rideStation(snapshot, context, seat);
    const entry = station && station({ filmSecond: start, side: "right" });
    if (
      !rig ||
      !owner ||
      !local ||
      rig.sites.get("seat")?.bone !== "hips" ||
      !station ||
      !entry
    )
      return fail("reference", "Missing seated body or independent carrying frame.");
    if (!rideMeets(Rigid.prepareCompose(owner.root)(local), entry.root))
      return fail("contact", "The entered seat point or normal misses the carrier.");

    // Pinocchio b4a22836a550 include/pinocchio/src/algorithm/frames.hxx:72-98
    // and unittest/frames.cpp:153-180. Carry the entry offset, including the
    // angular contribution to the velocity of the rider's displaced origin.
    const offset: Frame = Rigid.prepareRelative(entry.root)(owner.root);
    const read: DriveStation = (instant) => {
      const live = station(instant);
      if (!live) return undefined;
      const root = Rigid.prepareCompose(live.root)(offset);
      const { velocity, angularVelocity } = live;
      const linear = velocity && angularVelocity &&
        V.add(velocity, V.cross(angularVelocity, V.subtract(root.position, live.root.position)));
      if (
        !(V.length(root.position) <= Number.MAX_VALUE &&
        (!linear ||
        V.length(linear) <= Number.MAX_VALUE))
      )
        return undefined;
      return { root, velocity: linear, angularVelocity };
    };
    contacts.push({ ...held, action: row.action, start, end });
    for (const leg of legs) {
      const result = prepareMountLeg(
        snapshot,
        context,
        row,
        owner,
        rig,
        read,
        entered,
        leg,
        contacts,
        arms,
        footfalls,
      );
      if (!result.success) return result;
    }
    consumed.add(part);
    list.push({ start, end, read });
    spans.set(performer, list);
  }
  const terminal: number = context.terminal;
  for (const [performer, list] of spans) {
    const after = Search.prepareFirstAfter(list.length, (i) => list[i]!.start);
    roots.set(performer, (instant) => {
      const { filmSecond, side } = instant;
      const left = side === "left" || (side === undefined && filmSecond === terminal);
      let index = after(filmSecond) - 1;
      if (left && list[index]?.start === filmSecond) --index;
      const span = list[index];
      if (!span || filmSecond > span.end || (filmSecond === span.end && !left))
        return { success: true, value: null };
      const value = span.read(left ? { filmSecond, side: "left" } : instant);
      return value ? { success: true, value } : motionFailure("motion.mount", "reference", performer,
        "a live seat frame", "The seat disappeared or its motion exceeded the representable range.");
    });
  }
  return {
    success: true,
    value: {
      roots,
      arms,
      contacts,
      consumed,
      footfalls: footfalls.sort((a, b) => a.filmSecond - b.filmSecond),
    },
  };
}

interface IMount extends IRide {
  readonly footfalls: readonly Reader.IFootfall[];
}

interface ISpan {
  readonly start: number;
  readonly end: number;
  readonly read: DriveStation;
}

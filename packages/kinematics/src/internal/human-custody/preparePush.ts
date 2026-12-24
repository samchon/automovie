import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IPushPath } from "./IPushPath";
import { prepareApproach } from "./prepareApproach";
import { selectLiftGrip } from "./selectLiftGrip";

/** Couple both handles and the carrier to the same horizontal travel coordinate. */
export function preparePush(
  context: ICustodyAction,
  push: Extract<IHumanAction.Part, { type: "custodyPush" }>["props"],
  entry: Frame,
  contacts: Reader.IContact[],
): IAutoMovieResult<IPushPath, IAutoMovieCompilerFinding, null> {
  const { row, times, base, rigs, props } = context;
  const { performer, action } = row;
  const { carrier, handles, path, resistance } = push;
  const start = times.get(push.start);
  const end = times.get(push.end);
  const release = push.release === undefined
    ? row.interval.end
    : times.get(push.release);
  const set = push.set === undefined ? start : times.get(push.set);
  if (set !== undefined && start !== undefined && end !== undefined && release !== undefined &&
      row.interval.start <= set && set <= start && start < end && end <= release && release <= row.interval.end) {
    // Ordered handle and travel instants.
  } else return motionFailure("motion.custody", "timing", carrier, "ordered approach, travel and release",
    "The handle interval must contain the travel.");
  const actor = (time: number) => base(performer, {
    filmSecond: time,
    side: time === start ? "right" : "left",
  });
  const owner = actor(start);
  const final = actor(end);
  const rig = rigs.get(performer);
  if (!owner || !final || !rig || !handles.length || handles.length > 2 ||
      new Set(handles.map((h) => h.side)).size !== handles.length)
    return motionFailure("motion.custody", "reference", performer, "one or two distinct hands and a placed route",
      "The operator or handle assignment is missing or ambiguous.");
  const validNonNeg = (n: number) => n >= 0;
  const resistanceValid = resistance.type === "force"
    ? validNonNeg(resistance.newtons)
    : typeof resistance.coefficient === "number" && validNonNeg(resistance.coefficient) &&
      validNonNeg(typeof resistance.load === "number" ? resistance.load : resistance.load.share);
  if (!resistanceValid)
    return motionFailure("motion.custody", "range", carrier, "finite nonnegative resistance and load",
      "The carrier resistance is unresolved or invalid.");
  const from = owner.root.position;
  const delta = V.subtract(final.root.position, from);
  const horizontal = { ...delta, y: 0 };
  const distance2 = V.dot(horizontal, horizontal);
  let arrival = {
    position: V.add(entry.position, horizontal),
    rotation: entry.rotation,
  };
  if (path) {
    const [first, last] = path;
    if (push.frame || path.length !== 2 || !first || !last || first.against || last.against ||
        times.get(first.time) !== start || times.get(last.time) !== end)
      return motionFailure("motion.custody", "service", carrier, "a world path between the travel endpoints",
        "Intermediate steering or constrained stations require a separate route.");
    const resolve = (
      key: typeof first,
      subject: Reader.ISubject,
      time: number,
    ) => "type" in key.pose
      ? context.resolve(key.pose, entry, carrier, subject, time)
      : { success: true as const, value: key.pose };
    const open = resolve(first, owner, start);
    if (!open.success) return open;
    const close = resolve(last, final, end);
    if (!close.success) return close;
    if (!V.equals(open.value.position, entry.position) || Q.angle(open.value.rotation, entry.rotation) > 1e-9 ||
        (!distance2 &&
          (!V.equals(entry.position, close.value.position) ||
          Q.angle(entry.rotation, close.value.rotation) > 1e-9)))
      return motionFailure("motion.custody", "contact", carrier, "continuous travel from the entered carrier",
        "The carrier jumps or moves without a route.");
    arrival = close.value;
  }
  const position = V.prepareLerp(entry.position, arrival.position);
  const rotation = Q.prepareSlerp(entry.rotation, arrival.rotation);
  const at = (time: number): Frame => {
    if (time <= start || !distance2) return entry;
    if (time >= end) return arrival;
    const root = actor(time)!.root;
    const u = Math.min(
      1,
      Math.max(
        0,
        V.dot(V.subtract(root.position, from), horizontal) / distance2,
      ),
    );
    return { position: position(u), rotation: rotation(u) };
  };
  const keys: IFrameKey[] = [
    { time: start, pose: entry },
    { time: end, pose: arrival },
  ];
  for (const { side, site } of handles) {
    const local = props.sites.get(carrier)?.get(site);
    const palm = push.contact === "palm";
    const socket = rig.sites.get(
      (palm ? "palm" : "grip") + (side === "left" ? "Left" : "Right"),
    );
    if (!local || !socket) return motionFailure("motion.custody", "reference", site,
      "a measured handle and hand", "The contact has no material frame.");
    const surface = props.participants?.get(carrier)?.affordances?.find(
      (item) => item.id === site,
    );
    const diameter = !palm && surface?.symmetry === "round"
      ? surface.aperture
      : undefined;
    const selected = selectLiftGrip(
      context,
      rig,
      side,
      owner,
      socket.frame,
      local,
      keys,
      false,
      diameter,
      palm || surface?.symmetry === "none",
    );
    if (rig.human && selected.status === "missingEvidence") {
      return motionFailure(
        "motion.custody",
        "reference",
        selected.target,
        "complete articulated bones for handle wrap",
        selected.reason,
      );
    }
    if (rig.human && selected.status === "undecided") {
      const relative = (pose: Frame, root: Frame) => Rigid.prepareRelative(root)(
        Rigid.prepareCompose(pose)(local),
      ).position;
      const point = (v: Frame["position"]) => [v.x, v.y, v.z].map((n) => n.toFixed(3)).join(
        ", ",
      );
      return motionFailure(
        "motion.custody",
        "reach",
        site,
        "one wrap throughout travel",
        `The ${side} arm cannot maintain the handle at (${point(relative(entry, owner.root))}) to (${point(relative(arrival, final.root))}) m in the actor frame (${selected.reason}).`,
      );
    }
    const handle = selected.status === "admitted" ? selected.handle : local;
    if (set < start) {
      const approach = prepareApproach(
        context,
        side,
        set,
        start,
        Rigid.prepareCompose(entry)(handle),
        owner,
        selected.status === "admitted" ? selected.poses[0] : undefined,
      );
      if (!approach.success) return approach;
    }
    context.arms.push({
      performer,
      action,
      side,
      start,
      end: release,
      site: palm ? "palm" : undefined,
      at: ({ filmSecond }) => Rigid.prepareCompose(at(filmSecond))(handle),
    });
    contacts.push({
      performer,
      action,
      part: `${side}Hand`,
      start,
      end: release,
      counterpart: carrier,
      ...(palm ? { kind: "bear" as const, load: 0 } : { kind: "grip" as const }),
      support: { kind: "prop", subject: carrier, point: site, carries: false },
    });
  }
  return { success: true, value: { start, end, release, at } };
}

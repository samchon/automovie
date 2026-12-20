import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieMotionHumanPartSupport as Support,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { prepareFootwork } from "./prepareFootwork";

/** Bind the alternating feet while custody prepares the moving support. */
export function prepareBracedSteps(
  input: ISupportInput,
  props: Support<string>["props"],
  parts: readonly IHumanAction.Part[],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row, times } = input;
  function refuse(reason: string, index?: number) {
    return motionFailure("motion.support", "service", row.action, "alternating level plants with a held bearing",
      reason, index === undefined ? ["props", "contacts"] : ["props", "contacts", index]);
  }
  if (!props.contacts || props.keys?.length || props.flights?.length || props.selfContacts?.length)
    return refuse("The combined bearing needs another posture law.");
  const steps: Base.IFootfall<string>[] = [];
  const previous = new Map<string, Base.ISupportContact<string>>();
  let lift: number | undefined;
  for (const [i, contact] of props.contacts.entries()) {
    const { effector, target, start } = contact;
    if (effector.type === "held") {
      if (!parts.some((p) => p.type === "gripOn" && p.props.target.entity === effector.prop &&
          p.props.take !== false && p.props.release === undefined))
        return refuse("The bearing needs a grip on its prop.", i);
      continue;
    }
    if (effector.type !== "foot" || (effector.point ?? "sole") !== "sole" || contact.friction !== undefined ||
        contact.load || contact.strideFor !== undefined || (contact.kind && contact.kind !== "bear"))
      return refuse("Only whole-foot plants can alternate with the held bearing.", i);
    const side = effector.side;
    const prior = previous.get(side);
    if (!prior) {
      if (start !== undefined || target) return refuse("The opening sole must remain at entry.", i);
    } else {
      const leave = prior.end;
      const clearance = prior.lift ?? contact.lift;
      if (leave === undefined || start === undefined || !times.has(start) || !target ||
          !("type" in target) || target.type === "seat" || !clearance ||
          (lift !== undefined && lift !== clearance) || (contact.lift !== undefined && contact.lift !== clearance))
        return refuse("Each step needs a departure, landing, frame and common swing clearance.", i);
      lift = clearance;
      steps.push({ side, leave, time: start, point: "sole", target });
    }
    previous.set(side, contact);
  }
  if (previous.size !== 2 || [...previous.values()].some((c) => c.end !== undefined))
    return refuse("Both feet must finish planted.");
  steps.sort((a, b) => times.get(a.time)! - times.get(b.time)!);
  return prepareFootwork({ ...input, station(target) {
    const placed = input.station(target);
    if (!placed || !("type" in target) || target.type === "seat") return placed;
    let base = target;
    while (base.type === "offset" || base.type === "turn") base = base.of;
    if (base.type !== "site" || (base.entity ?? row.performer) !== row.performer) return placed;
    // A sole names the surface beneath it. Opposing material normals
    // differ by a half turn about the shared forward axis.
    const { position, rotation } = placed.frame;
    return { ...placed, frame: { position, rotation: Q.multiply(rotation, { x: 0, y: 0, z: 1, w: 0 }) } };
  } }, { start: "start", end: "end", steps, lift });
}

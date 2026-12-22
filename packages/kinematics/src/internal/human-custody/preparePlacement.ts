import {
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IGripWindow } from "./IGripWindow";
import type { IHold } from "./IHold";
import { gripFreedom } from "./gripFreedom";
import { heldFrame } from "./heldFrame";
import { appendPlacementKeys } from "./appendPlacementKeys";
import { prepareHeldStages } from "./prepareHeldStages";
import { prepareHoldPath } from "./prepareHoldPath";
import { prepareJoin } from "./prepareJoin";
import { prepareRigidPath } from "./prepareRigidPath";
import { regripEntered } from "./regripEntered";
import { selectGrip } from "./selectGrip";
import { stagedSpans } from "./stagedSpans";

interface IPlacement extends IFrameKey {
  readonly mount?: { carrier: string; site: string; frame: Frame };
}

/** Bring a held prop to its place, let go of it there and draw the hands back. */
export function preparePlacement(
  context: ICustodyAction,
  hold: IHold,
  request: Extract<IHumanAction.Part, { type: "custodyPlace" }>["props"],
): IAutoMovieResult<IPlacement, IAutoMovieCompilerFinding, null> {
  const { row, times, props, rigs, base, arms } = context;
  const { prop, target, via, support, side } = request;
  const start = times.get(request.start);
  const time = times.get(request.time);
  const release = times.get(request.holdEnd ?? request.time);
  const end = times.get(request.end);
  if (start !== undefined && time !== undefined && release !== undefined && end !== undefined &&
      row.interval.start <= start && start < time && time <= release && release <= end && end <= row.interval.end) {
    // Ordered placement clock.
  } else return motionFailure("motion.custody", "timing", prop,
    "an ordered approach, settlement, release and withdrawal", "The placement clock is incomplete or reversed.");
  const lead = hold.grips.find((g) => g.side === side && g.start <= start);
  const enteredSupport = support && hold.grips.find((g) =>
    g.side === support.side && g.site === support.site && g.start <= start);
  const joiningSupport = support && !enteredSupport && support.side !== side &&
    support.start !== undefined && times.get(support.start) === start && row.entry < start;
  if (!lead || (support && (support.side === side || (!enteredSupport && !joiningSupport))))
    return motionFailure("motion.custody", "reference", prop,
      "the named grips before the approach", "The placing hand or supporting handle is absent.");
  const slab = request.freedom && request.freedom !== "preferred" && request.freedom.type === "slab"
    ? request.freedom : undefined;
  if (target.type === "wear" || request.bond || request.through || request.keep || request.recourse?.length ||
      request.upright || request.attitude !== undefined ||
      (request.freedom && request.freedom !== "preferred" && request.freedom.type !== "fixed" && !slab) ||
      (slab && (target.type !== "rest" || slab.turn || slab.bias !== undefined || (slab.of && slab.of.type !== "world"))) ||
      (support && (support.freedom.type !== "fixed" ||
        (support.start !== undefined && times.get(support.start) !== start) ||
        (support.end !== undefined && times.get(support.end) !== release))))
    return motionFailure("motion.custody", "service", prop,
      "a rigid placement with simultaneous release", "The destination needs another support or clearance law.");
  if (target.type === "rest" && context.moving(target.on)) return motionFailure("motion.custody", "service", prop,
    "a stationary destination", "The prop would need a moving support after release.");
  const { setback, retreat = setback } = request;
  if (typeof setback !== "number" || typeof retreat !== "number" || setback < 0 || retreat < 0)
    return motionFailure("motion.custody", "service", prop, "an approach and a retreat in metres, 0 or more",
      "The placement states a proportional or negative distance.");
  const owner = base(row.performer, { filmSecond: start });
  let entry = owner && heldFrame(hold, owner, start, rigs);
  if (!owner || !entry) return motionFailure("motion.custody", "reference", prop,
    "a posed hand before placement", "The held frame cannot be read.");
  let landing: Frame;
  if (target.type === "mount") {
    const carrier = props.declarations.find((item) => item.id === target.entity);
    const socket = props.sites.get(target.entity)?.get(target.site);
    if (!carrier || !socket) return motionFailure("motion.custody", "reference", target.site,
      "an oriented socket on the destination", "The mounting frame is missing.");
    // Earlier and later joint drives need not move the socket during this
    // approach. Bind its actual pose once when the whole window is at rest.
    const drive = props.drives?.has(carrier.id) ? props.drives : undefined;
    const restingMount = carrier.mounted && context.mountRests?.(carrier.id, target.site, start, end);
    if (carrier.id === prop || carrier.held || carrier.worn || carrier.mate ||
        (carrier.mounted && !restingMount) ||
        carrier.tracks?.length || (drive && !drive.rests?.(carrier.id, target.site, { start, end })))
      return motionFailure("motion.custody", "service", carrier.id, "a stationary independent carrier",
        "Seating on a moving support needs a tracked approach.");
    let frame: Frame | undefined;
    if (restingMount) {
      const resolved = context.resolve({ type: "site", entity: carrier.id, site: target.site }, entry, prop, owner, time);
      if (!resolved.success) return resolved;
      frame = resolved.value;
    } else {
      frame = drive ? drive.at(carrier.id, target.site, { filmSecond: time }, carrier.frame)
        : Rigid.prepareCompose(carrier.frame)(socket);
    }
    if (!frame) return motionFailure("motion.custody", "reference", target.site,
      "the socket at settlement", "The driven mount cannot be observed.");
    landing = frame;
  } else {
    const result = context.resolve(target.on, entry, prop, owner, time);
    if (!result.success) return result;
    landing = result.value;
  }
  const site: Frame | undefined = via === undefined ? undefined : props.sites.get(prop)?.get(via);
  if (via !== undefined && !site) return motionFailure("motion.custody", "reference", via,
    "a measured placement site", "The held prop has no such socket.");
  if (slab) {
    // The face may lie at any turn about its normal, so the prop keeps the turn
    // that it comes with. The site stays where it is, which preserves an
    // off-centre contact.
    const axis = Q.rotateVector(slab.of?.type === "world" ? slab.of.transform.rotation : landing.rotation, slab.normal);
    const length = V.length(axis);
    // Detect overflow in vector length arithmetic.
    if (length > 0 && length !== Infinity) {
      // Valid nonzero slab normal.
    } else return motionFailure("motion.custody", "parameter", prop, "a nonzero finite slab normal",
      "The resting face has no rotation axis.");
    const entered = site ? Q.multiply(entry.rotation, site.rotation) : entry.rotation;
    const spin = Geometry.prepareSwingTwistComponent(axis)(Q.multiply(entered, Q.inverse(landing.rotation)));
    if (spin) landing = { ...landing, rotation: Q.multiply(spin, landing.rotation) };
  }
  const pose: Frame = site ? Rigid.prepareParent(site)(landing) : landing;
  const direction = Q.rotateVector(landing.rotation, request.approach ?? { x: 0, y: -1, z: 0 });
  const regripped = regripEntered(context, hold, owner, [{ time, pose }]);
  if (!regripped.success) return regripped;
  if (regripped.value) entry = heldFrame(hold, owner, start, rigs)!;
  const stages = prepareHeldStages(context, owner, prop, entry, start, request.stages);
  if (!stages.success) return stages;
  const path = appendPlacementKeys("motion.custody", stages.value, time, pose, direction, setback);
  if (!path.success) return path;
  // The last stretch runs along the direction of approach, down to the place itself.
  const inserted: number = setback > 0 ? stages.value.at(-2)!.time : time;
  if (release > time) stages.value.push({ time: release, pose });
  if (joiningSupport && support) {
    const raw = props.sites.get(prop)?.get(support.site);
    const rig = rigs.get(row.performer);
    const socket = rig?.sites.get(support.side === "left" ? "gripLeft" : "gripRight");
    if (!raw || !rig || !socket || socket.bone !== `${support.side}Hand`)
      return motionFailure("motion.custody", "reference", support.site,
        "an oriented supporting handle on the prop", "The supporting handle or grip socket is missing.");
    const choice = selectGrip({ context, rig, owner, side: support.side, prop, site: support.site, handle: raw,
      keys: stages.value, middle: false });
    if (!choice.success) return choice;
    const joining: IGripWindow = { side: support.side, site: support.site, ...choice.value, start, end: release };
    const joined = prepareJoin(context, prop, hold.grips[0]!, joining, row.entry);
    if (!joined.success) return joined;
    hold.grips.push(joining);
  }
  const moved = prepareHoldPath(hold, row, stages.value, false, base,
    [...stagedSpans(request.stages, times), { start: inserted, end: release }]);
  if (!moved.success) return moved;
  if (retreat > 0 && release === end) return motionFailure("motion.custody", "timing", request.end,
    "positive time to withdraw", "The hand cannot retreat instantaneously.");
  if (end > release) {
    for (const grip of hold.grips) {
      const from: Frame = Rigid.prepareCompose(pose)(grip.local);
      const to: Frame = { position: V.subtract(from.position, V.scale(direction, retreat)), rotation: from.rotation };
      const read = prepareRigidPath([{ time: release, pose: from }, { time: end, pose: to }])!;
      arms.push({ performer: row.performer, side: grip.side, action: row.action,
        start: release, end, kept: [{ start: release, end: release }], at: (instant) => read(instant.filmSecond),
        // The hand draws back in the attitude that it held the prop in.
        terms: () => ({ free: gripFreedom(row.performer, prop, grip, 1), span: null, on: null }) });
    }
  }
  const mount = target.type === "mount" ? {
    carrier: target.entity, site: target.site, frame: Rigid.prepareRelative(landing)(pose),
  } : undefined;
  return { success: true, value: { time: release, pose, mount } };
}

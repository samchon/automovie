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
import type { IHold } from "./IHold";
import { heldFrame } from "./heldFrame";
import { appendPlacementKeys } from "./appendPlacementKeys";
import { prepareHeldStages } from "./prepareHeldStages";
import { prepareHoldPath } from "./prepareHoldPath";
import { prepareRigidPath } from "./prepareRigidPath";

interface IPlacement extends IFrameKey {
  readonly mount?: { carrier: string; site: string; frame: Frame };
}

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
  if (start === undefined || time === undefined || release === undefined || end === undefined ||
      !(row.interval.start <= start && start < time && time <= release && release <= end && end <= row.interval.end))
    return motionFailure("motion.custody", "timing", prop,
      "an ordered approach, settlement, release and withdrawal", "The placement clock is incomplete or reversed.");
  const lead = hold.grips.find((g) => g.side === side && g.start <= start);
  if (!lead || (support && (support.side === side ||
      !hold.grips.some((g) => g.side === support.side && g.site === support.site && g.start <= start))))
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
  function distance(value: typeof request.setback): number | undefined {
    if (typeof value === "number") return value;
    if (value && (!("type" in value) || value.type !== "default" || value.key !== "place.setback" ||
        value.share !== undefined || value.load !== undefined)) return undefined;
    const matches = row.defaults.filter((use) => use.key === "place.setback");
    if (matches.length !== 1) return undefined;
    const use = matches[0]!;
    const { source } = use;
    if (source.type === "provisional" || !(source.type === "cited" ? source.citation : source.formula).trim())
      return undefined;
    return use.unit === "m" && typeof use.value === "number" ? use.value : undefined;
  }
  const setback = distance(request.setback);
  const retreat = request.retreat === undefined ? setback : distance(request.retreat);
  if (setback === undefined || !Number.isFinite(setback) || setback < 0 ||
      retreat === undefined || !Number.isFinite(retreat) || retreat < 0)
    return motionFailure("motion.custody", "service", prop, "a measured approach and retreat in metres",
      "No supported setback or withdrawal distance was supplied.");
  const owner = base(row.performer, { filmSecond: start });
  const entry = owner && heldFrame(hold, owner, start, rigs);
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
    if (carrier.id === prop || carrier.held || carrier.worn || carrier.mate || carrier.mounted ||
        carrier.tracks?.length || (drive && !drive.rests?.(carrier.id, target.site, { start, end })))
      return motionFailure("motion.custody", "service", carrier.id, "a stationary independent carrier",
        "Seating on a moving support needs a tracked approach.");
    const frame = drive ? drive.at(carrier.id, target.site, { filmSecond: time }, carrier.frame)
      : Rigid.prepareCompose(carrier.frame)(socket);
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
    // Project the entered site rotation onto the allowed spins. Keeping the
    // site's position fixed also preserves an off-centre contact after yaw.
    const axis = Q.rotateVector(slab.of?.type === "world" ? slab.of.transform.rotation : landing.rotation, slab.normal);
    const length = V.length(axis);
    if (!(length > 0 && Number.isFinite(length)))
      return motionFailure("motion.custody", "parameter", prop, "a nonzero finite slab normal",
        "The resting face has no rotation axis.");
    const entered = site ? Q.multiply(entry.rotation, site.rotation) : entry.rotation;
    const spin = Geometry.prepareSwingTwistComponent(axis)(Q.multiply(entered, Q.inverse(landing.rotation)));
    if (spin) landing = { ...landing, rotation: Q.multiply(spin, landing.rotation) };
  }
  const pose: Frame = site ? Rigid.prepareParent(site)(landing) : landing;
  const stages = prepareHeldStages(context, owner, prop, entry, start, request.stages);
  if (!stages.success) return stages;
  const direction = Q.rotateVector(landing.rotation, request.approach ?? { x: 0, y: -1, z: 0 });
  const path = appendPlacementKeys("motion.custody", stages.value, time, pose, direction, setback);
  if (!path.success) return path;
  if (release > time) stages.value.push({ time: release, pose });
  const moved = prepareHoldPath(hold, row, stages.value, false, base);
  if (!moved.success) return moved;
  if (retreat > 0 && release === end) return motionFailure("motion.custody", "timing", request.end,
    "positive time to withdraw", "The hand cannot retreat instantaneously.");
  if (end > release) {
    for (const grip of hold.grips) {
      const from: Frame = Rigid.prepareCompose(pose)(grip.local);
      const to: Frame = { position: V.subtract(from.position, V.scale(direction, retreat)), rotation: from.rotation };
      const read = prepareRigidPath([{ time: release, pose: from }, { time: end, pose: to }])!;
      arms.push({ performer: row.performer, side: grip.side, action: row.action,
        start: release, end, at: (instant) => read(instant.filmSecond) });
    }
  }
  const mount = target.type === "mount" ? {
    carrier: target.entity, site: target.site, frame: Rigid.prepareRelative(landing)(pose),
  } : undefined;
  return { success: true, value: { time: release, pose, mount } };
}

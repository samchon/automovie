import {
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
import { prepareHeldStages } from "./prepareHeldStages";
import { prepareHoldPath } from "./prepareHoldPath";
import { prepareRigidPath } from "./prepareRigidPath";

export function preparePlacement(
  context: ICustodyAction,
  hold: IHold,
  request: Extract<IHumanAction.Part, { type: "custodyPlace" }>["props"],
): IAutoMovieResult<IFrameKey, IAutoMovieCompilerFinding, null> {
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
  if (target.type !== "rest" || request.bond || request.through || request.keep || request.recourse?.length ||
      request.upright || request.attitude !== undefined ||
      (request.freedom && request.freedom !== "preferred" && request.freedom.type !== "fixed") ||
      (support && (support.freedom.type !== "fixed" ||
        (support.start !== undefined && times.get(support.start) !== start) ||
        (support.end !== undefined && times.get(support.end) !== release))))
    return motionFailure("motion.custody", "service", prop,
      "a rigid placement with simultaneous release", "The destination needs another support or clearance law.");
  if (context.moving(target.on)) return motionFailure("motion.custody", "service", prop,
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
  if (setback !== 0 || retreat === undefined || !Number.isFinite(retreat) || retreat < 0)
    return motionFailure("motion.custody", "service", prop, "a direct approach and a measured retreat in metres",
      "No supported setback or withdrawal distance was supplied.");
  const owner = base(row.performer, { filmSecond: start });
  const entry = owner && heldFrame(hold, owner, start, rigs);
  if (!owner || !entry) return motionFailure("motion.custody", "reference", prop,
    "a posed hand before placement", "The held frame cannot be read.");
  const result = context.resolve(target.on, entry, prop, owner, time);
  if (!result.success) return result;
  const site: Frame | undefined = via === undefined ? undefined : props.sites.get(prop)?.get(via);
  if (via !== undefined && !site) return motionFailure("motion.custody", "reference", via,
    "a measured placement site", "The held prop has no such socket.");
  const pose: Frame = site ? Rigid.prepareParent(site)(result.value) : result.value;
  const stages = prepareHeldStages(context, owner, prop, entry, start, request.stages);
  if (!stages.success) return stages;
  stages.value.push({ time, pose });
  if (release > time) stages.value.push({ time: release, pose });
  const moved = prepareHoldPath(hold, row, stages.value, false, base);
  if (!moved.success) return moved;
  if (retreat > 0 && release === end) return motionFailure("motion.custody", "timing", request.end,
    "positive time to withdraw", "The hand cannot retreat instantaneously.");
  if (end > release) {
    const direction = Q.rotateVector(result.value.rotation, request.approach ?? { x: 0, y: -1, z: 0 });
    for (const grip of hold.grips) {
      const from: Frame = Rigid.prepareCompose(pose)(grip.local);
      const to: Frame = { position: V.subtract(from.position, V.scale(direction, retreat)), rotation: from.rotation };
      const read = prepareRigidPath([{ time: release, pose: from }, { time: end, pose: to }])!;
      arms.push({ performer: row.performer, side: grip.side, action: row.action,
        start: release, end, at: (instant) => read(instant.filmSecond) });
    }
  }
  return { success: true, value: { time: release, pose } };
}

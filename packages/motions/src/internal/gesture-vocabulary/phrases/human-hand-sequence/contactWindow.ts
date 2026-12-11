import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { UP } from "../../../reference-frames/UP";
import { ZERO } from "../../../reference-frames/ZERO";
import { prepareHumanBeneath } from "../../../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../../../reference-frames/prepareHumanFrame";
import type { IBoundContact } from "./IBoundContact";
import type { HeldWristWindow } from "./HeldWristWindow";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";

/** Record only holds whose relative wrist and target can be kept by a joint curve. */
export function contactWindow(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  contact: IBoundContact,
  start: number,
  end: number,
  duration: number,
  riding?: HeldWristWindow,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedContact, IAutoMovieMotionError, null> {
  let target: IAutoMovieMotionFrameTarget = contact.authored.target;
  const frames: IAutoMovieMotionFrameTarget[] = [];
  while (target.type === "offset") {
    frames.push(target);
    target = target.of;
  }
  const held: boolean = target.type === "held" &&
    (target.prop === context.entry.holds[side] ||
      (riding !== undefined && target.prop === riding.prop && start >= riding.start && end <= riding.end)) &&
    frames.every((frame: IAutoMovieMotionFrameTarget): boolean => frame.type === "offset" && frame.axes !== "world");
  const still: boolean = context.carrier === undefined && (context.beneath?.length ?? 0) === 0;
  let support: IAutoMovieMotionHumanContactWindow.ISupport;
  let local: IAutoMovieRigidTransform;
  if (held && target.type === "held") {
    support = { kind: "prop", subject: target.prop, carries: false };
    local = AutoMovieEngineRigidTransform.prepareRelative(
      prepareHumanFrame(context, target)(prepareHumanBeneath(context)).at(start),
    )(contact.frame);
  } else if (still && (target.type === "world" || target.type === "surface")) {
    support = { kind: "ground", height: contact.frame.position.y };
    local = { position: { ...contact.frame.position, y: 0 }, rotation: contact.frame.rotation };
  } else if (still && (target.type === "site" || target.type === "root") && target.entity !== undefined &&
    context.prop(target.entity).restsThrough?.(context.offset + end) === true) {
    support = {
      kind: "prop", subject: target.entity, carries: false,
      ...(target.type === "site" ? { point: target.site } : {}),
    };
    local = frames.length === 0
      ? { position: ZERO, rotation: AutoMovieEngineQuaternion.identity() }
      : AutoMovieEngineRigidTransform.prepareRelative(
          prepareHumanFrame(context, target)().at(start),
        )(contact.frame);
  } else
    return refuseHumanMotion({
      kind: "reach", axis: contact.axis, value: contact.authored.target,
      reason: "the contact frame is not proven stationary relative to this wrist over its hold",
      fix: "use a stationary wrist and target, carry the wrist in the held frame, or use a touch without a hold",
    }, context.offset + start, contact.frame.position);
  const name: string = contact.authored.digit;
  const region: AutoMovieHumanoidRegion = `${name}${side === "left" ? "Left" : "Right"}` as AutoMovieHumanoidRegion;
  const value: IAutoMovieMotionHumanPreparedContact = {
    part: `${side}Hand`,
    kind: "bear",
    load: 0,
    region,
    support,
    start: start / duration,
    end: end / duration,
    material: {
      bone: context.body.surfaces.regions[region].bone,
      point: local.position,
      normal: AutoMovieEngineQuaternion.rotateVector(local.rotation, UP),
      clearance: 0,
    },
  };
  return { success: true, value };
}

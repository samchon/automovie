import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryRotationOperations as Rotation,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";

export function prepareHeldStages(
  context: ICustodyAction,
  owner: Reader.ISubject,
  prop: string,
  entry: Frame,
  start: number,
  stages: Extract<IHumanAction.Part, { type: "gripOn" }>["props"]["stages"],
  opposedSite?: string,
): IAutoMovieResult<IFrameKey[], IAutoMovieCompilerFinding, null> {
  const keys: IFrameKey[] = [{ time: start, pose: entry }];
  for (const stage of stages ?? []) {
    if (stage.type !== "goal") return motionFailure("motion.custody", "service", stage.type,
      "a held prop goal", "The stage needs another arm law.");
    const { goal } = stage;
    const { effector, target } = goal;
    if (effector.type !== "held" || effector.prop !== prop || effector.axis || effector.along !== undefined ||
        goal.track === "live" || goal.approach || goal.setback || goal.retreat || goal.delay ||
        goal.tolerance || goal.margin || (goal.freedom && goal.freedom.type !== "fixed") ||
        (goal.align ?? (target.type === "site" ? "contact" : "frame")) !== "frame")
      return motionFailure("motion.custody", "service", prop,
        "a frozen held frame", "The requested stage needs a contact or moving target solve.");
    const time: number | undefined = context.times.get(stage.start);
    const end: number | undefined = stage.end === undefined ? time : context.times.get(stage.end);
    if (time === undefined || end === undefined || time > end)
      return motionFailure("motion.custody", "timing", stage.start,
        "ordered stage anchors", "The held stage has no bound window.");
    let pose: Frame;
    let carrySocket: Frame | undefined;
    if (target.type === "place" && target.name === "carry") {
      const carrySide = target.side;
      if (carrySide !== "left" && carrySide !== "right")
        return motionFailure("motion.custody", "parameter", target.name,
          "a single carrying side", "The carrying socket requires a left or right side.");
      const rig = context.rigs.get(owner.id);
      const grip = rig?.sites.get(carrySide === "left" ? "gripLeft" : "gripRight");
      const at = time !== start ? context.base(owner.id, { filmSecond: time }) : owner;
      const bones = at?.bones;
      const shoulder = bones?.[Index[`${carrySide}UpperArm`]]?.worldPosition;
      const elbow = bones?.[Index[`${carrySide}LowerArm`]]?.worldPosition;
      const hand = bones?.[Index[`${carrySide}Hand`]];
      if (!at || !rig || !grip || grip.bone !== `${carrySide}Hand` || !shoulder || !elbow || !hand)
        return motionFailure("motion.custody", "reference", target.name,
          "measured arm bones and grip socket", "The carrying socket cannot be computed from this rig.");
      // Right-angle forearm carry derived from this performer's measured upper/lower arm bones,
      // with lateral trunk clearance proportional to upper-arm length so the elbow clears the ribcage.
      const up = { x: 0, y: 1, z: 0 };
      const ahead = { x: 0, y: 0, z: 1 };
      const outward = carrySide === "left" ? 1 : -1;
      const upper = V.distance(elbow, shoulder);
      const lower = V.distance(hand.worldPosition, elbow);
      const forearm = V.normalize(V.subtract(hand.worldPosition, elbow));
      const basePos = V.addScaled(V.addScaled(shoulder, up, -upper), ahead, lower);
      const forearmRadius = rig.measures?.get("forearmRadius");
      const clearance = forearmRadius !== undefined && forearmRadius > 0 ? 1.5 * forearmRadius : 0.15 * upper;
      const wristLocal: Frame = {
        position: { x: basePos.x + outward * clearance, y: basePos.y, z: basePos.z },
        rotation: Q.multiply(Rotation.prepareShortestArcFrom(forearm)(ahead), hand.worldRotation),
      };
      const socketWorld = Rigid.prepareCompose(at.root)(Rigid.prepareCompose(wristLocal)(grip.frame));
      pose = goal.offset ? Rigid.prepareCompose(socketWorld)(goal.offset) : socketWorld;
      carrySocket = pose;
    } else {
      const moving = context.moving(target);
      if (moving && end > time && goal.track !== "frozen")
        return motionFailure("motion.custody", "service", prop,
          "a frozen target", "Holding this target requires tracking a moving carrier.");
      const at = moving && time !== start ? context.base(owner.id, { filmSecond: time }) : owner;
      if (!at) return motionFailure("motion.custody", "reference", stage.start,
        "a posed performer at the stage", "The target has no opening frame.");
      const result = context.resolve(target, entry, prop, at, time);
      if (!result.success) return result;
      pose = goal.offset ? Rigid.prepareCompose(result.value)(goal.offset) : result.value;
    }
    if (effector.site !== undefined) {
      const handle = context.props.sites.get(prop)?.get(effector.site);
      if (!handle) return motionFailure("motion.custody", "reference", effector.site,
        "an oriented site on the held prop", "The stage has no measured effector.");
      // A proportional carry target aligns +Y with the inward palm normal.
      // For a fixed-side handle whose outward normal opposes the palm, flip
      // about its shaft axis (+X) so the palm stays inward and the shaft upright.
      const frame = effector.site === opposedSite && target.type === "proportional"
        ? { position: handle.position, rotation: Q.multiply(handle.rotation, { x: 1, y: 0, z: 0, w: 0 }) }
        : handle;
      pose = Rigid.prepareParent(frame)(pose);
    }
    keys.push(carrySocket ? { time, pose, carrySocket } : { time, pose });
    if (end > time) keys.push(carrySocket ? { time: end, pose, carrySocket } : { time: end, pose });
  }
  return { success: true, value: keys };
}

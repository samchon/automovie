import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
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
import { prepareCarrySocket } from "./prepareCarrySocket";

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
        goal.tolerance || goal.margin || (goal.freedom &&
          goal.freedom.type !== "fixed") ||
        (goal.align ??
          (target.type === "site" ? "contact" : "frame")) !== "frame")
      return motionFailure("motion.custody", "service", prop,
        "a frozen held frame", "The requested stage needs a contact or moving target solve.");
    const time: number | undefined = context.times.get(stage.start);
    const end: number | undefined = stage.end === undefined
      ? time
      : context.times.get(stage.end);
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
      const grip = rig?.sites.get(
        carrySide === "left" ? "gripLeft" : "gripRight",
      );
      const at = time !== start
        ? context.base(owner.id, { filmSecond: time })
        : owner;
      if (!at || !rig || !grip || grip.bone !== `${carrySide}Hand`)
        return motionFailure("motion.custody", "reference", target.name,
          "a measured hand socket", "The carrying socket cannot be computed from this rig.");
      const flexion = context.row.defaults.find(
        (item) => item.key === "carry.elbow",
      );
      if (
        flexion &&
        (flexion.unit !== "degrees" ||
        typeof flexion.value !== "number")
      )
        return motionFailure("motion.custody", "parameter", flexion.key, "a carrying angle in degrees",
          "The elbow default is not an angle.");
      // The undeviated forearm points ahead, perpendicular to a hanging upper arm.
      const socket = prepareCarrySocket(
        rig,
        at,
        carrySide,
        grip.frame,
        typeof flexion?.value === "number" ? flexion.value : 90,
      );
      if (!socket.success) return socket;
      pose =
        goal.offset ? Rigid.prepareCompose(socket.value)(goal.offset) : socket.value;
      carrySocket = pose;
    } else {
      const moving = context.moving(target);
      if (moving && end > time && goal.track !== "frozen")
        return motionFailure("motion.custody", "service", prop,
          "a frozen target", "Holding this target requires tracking a moving carrier.");
      const at = moving && time !== start
        ? context.base(owner.id, { filmSecond: time })
        : owner;
      if (!at) return motionFailure("motion.custody", "reference", stage.start,
        "a posed performer at the stage", "The target has no opening frame.");
      const result = context.resolve(target, entry, prop, at, time);
      if (!result.success) return result;
      pose =
        goal.offset ? Rigid.prepareCompose(result.value)(goal.offset) : result.value;
    }
    if (effector.site !== undefined) {
      const handle = context.props.sites.get(prop)?.get(effector.site);
      if (!handle) return motionFailure("motion.custody", "reference", effector.site,
        "an oriented site on the held prop", "The stage has no measured effector.");
      // A proportional carry target aligns +Y with the inward palm normal.
      // For a fixed-side handle whose outward normal opposes the palm, flip
      // about its shaft axis (+X) so the palm stays inward and the shaft upright.
      const frame = effector.site === opposedSite && target.type === "proportional"
        ? {
            position: handle.position,
            rotation: Q.multiply(handle.rotation, { x: 1, y: 0, z: 0, w: 0 }),
          }
        : handle;
      pose = Rigid.prepareParent(frame)(pose);
    }
    keys.push(carrySocket ? { time, pose, carrySocket } : { time, pose });
    if (end > time)
      keys.push(carrySocket ? { time: end, pose, carrySocket } : { time: end, pose });
  }
  return { success: true, value: keys };
}

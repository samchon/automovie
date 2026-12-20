import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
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
    if (target.type === "place" && target.name === "carry")
      return motionFailure("motion.custody", "service", target.name,
        "measured trunk clearance and the carry elbow angle",
        "The carrying socket cannot be inferred from the lift distance.");
    const moving = context.moving(target);
    if (moving && end > time && goal.track !== "frozen")
      return motionFailure("motion.custody", "service", prop,
        "a frozen target", "Holding this target requires tracking a moving carrier.");
    const at = moving && time !== start ? context.base(owner.id, { filmSecond: time }) : owner;
    if (!at) return motionFailure("motion.custody", "reference", stage.start,
      "a posed performer at the stage", "The target has no opening frame.");
    const result = context.resolve(target, entry, prop, at, time);
    if (!result.success) return result;
    let pose: Frame = goal.offset ? Rigid.prepareCompose(result.value)(goal.offset) : result.value;
    if (effector.site !== undefined) {
      const handle = context.props.sites.get(prop)?.get(effector.site);
      if (!handle) return motionFailure("motion.custody", "reference", effector.site,
        "an oriented site on the held prop", "The stage has no measured effector.");
      pose = Rigid.prepareParent(handle)(pose);
    }
    keys.push({ time, pose });
    if (end > time) keys.push({ time: end, pose });
  }
  return { success: true, value: keys };
}

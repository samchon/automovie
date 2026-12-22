import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanCustody as Custody,
  IAutoMovieMotionHumanEffectorHeld as Held,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { effectorSite } from "../human-goals/effectorSite";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { heldMaterial } from "../human-held-reach/heldMaterial";
import { motionFailure } from "../motion/motionFailure";
import type { IStrikeMaterial } from "./IStrikeMaterial";
import type { IStrikePlan } from "./IStrikePlan";

/** The striking part on the bone that carries it. */
export function strikeMaterial(
  context: IGoalContext,
  row: Reader.IAction,
  plan: IStrikePlan,
  tool: Custody.ITool | undefined,
  startName: string,
): IAutoMovieResult<IStrikeMaterial, IAutoMovieCompilerFinding, null> {
  const { side, goal, start, end } = plan;
  const { effector } = goal;
  const path: string[] = [row.action, "effector"];
  let alignment: IStrikeMaterial["alignment"] = goal.align ?? (goal.target.type === "site" ? "contact" : "frame");
  if (effector.type === "held" && side) {
    let point: Held = effector;
    if (tool?.prop === effector.prop) {
      if (tool.side !== side || effector.axis || effector.along !== undefined ||
          (effector.site !== undefined && effector.site !== (tool.edge ?? tool.tip)))
        return motionFailure("motion.strike", "conflict", tool.prop, "one working point and holding hand",
          "The strike contradicts the wielded tool.", path);
      const axis = tool.from !== undefined && tool.edge !== tool.tip
        ? { from: tool.from, to: tool.tip, edge: tool.edge } : undefined;
      point = { ...effector, site: tool.edge ?? tool.tip, axis };
      if (tool.edge !== undefined) alignment = "edge";
      else if (axis) alignment = "shaft";
    } else if (effector.axis && !effector.axis.edge) alignment = "axis";
    const held = heldMaterial(context, row, side, {
      type: "goal", start: startName, goal: { ...goal, effector: point },
    }, start, end);
    if (!held.success) return held;
    return { success: true, value: { bone: `${side}Hand`, frame: held.value, alignment } };
  }
  const name: string | undefined = effectorSite(effector, side ?? undefined);
  if (name === undefined) return motionFailure("motion.strike", "service", effector.type,
    "a part of the body or a held contact", "The effector names no part that can strike.", path);
  const rig = context.rigs.get(row.performer);
  const site = rig?.sites.get(name);
  if (!site) return motionFailure("motion.strike", "reference", name, "a measured striking part",
    "The striking part is unavailable on the performer.", path);
  let frame: Frame = site.frame;
  if (effector.type === "hand" && effector.surface === "wrist")
    frame = { position: { x: 0, y: 0, z: 0 }, rotation: frame.rotation };
  if ((effector.type === "shin" || effector.type === "forearm") && effector.at !== undefined) {
    // The share runs from the joint of the bone to the next joint.
    const distal = rig?.skeleton?.bones.find((bone) => bone.parent === site.bone)?.rest.translation;
    if (!distal) return motionFailure("motion.strike", "reference", site.bone, "a measured segment length",
      "The striking point has no share of an unmeasured segment.", [...path, "at"]);
    const from: number = V.dot(frame.position, distal) / V.dot(distal, distal);
    frame = { position: V.addScaled(frame.position, distal, effector.at - from), rotation: frame.rotation };
  }
  return { success: true, value: { bone: site.bone, frame, alignment } };
}

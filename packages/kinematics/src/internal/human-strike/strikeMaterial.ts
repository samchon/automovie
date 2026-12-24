import type {
  IAutoMovieMotionHumanCustody as Custody,
  IAutoMovieMotionHumanEffectorHeld as Held,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import { handSite } from "../human-goals/handSite";
import { heldMaterial } from "../human-held-reach/heldMaterial";
import { motionFailure } from "../motion/motionFailure";
import type { IStrikeMaterial } from "./IStrikeMaterial";
import type { IStrikePlan } from "./IStrikePlan";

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
  let alignment: IStrikeMaterial["alignment"] = goal.align ??
    (goal.target.type === "site" ? "contact" : "frame");
  if (effector.type === "held") {
    let point: Held = effector;
    if (tool?.prop === effector.prop) {
      if (tool.side !== side || effector.axis || effector.along !== undefined ||
          (effector.site !== undefined &&
            effector.site !== (tool.edge ??
            tool.tip)))
        return motionFailure("motion.strike", "conflict", tool.prop, "one working point and holding hand",
          "The strike contradicts the wielded tool.", path);
      const axis = tool.from !== undefined && tool.edge !== tool.tip
        ? { from: tool.from, to: tool.tip, edge: tool.edge }
        : undefined;
      point = { ...effector, site: tool.edge ?? tool.tip, axis };
      if (tool.edge !== undefined) alignment = "edge";
      else if (axis) alignment = "shaft";
    } else if (effector.axis && !effector.axis.edge) alignment = "axis";
    const held = heldMaterial(
      context,
      row,
      side,
      {
        type: "goal",
        start: startName,
        goal: { ...goal, effector: point },
      },
      start,
      end,
    );
    if (!held.success) return held;
    return { success: true, value: { frame: held.value, alignment } };
  }
  if (effector.type !== "hand" && effector.type !== "foot")
    return motionFailure("motion.strike", "service", effector.type, "a hand, foot or held contact",
      "The effector needs a different chain from the terminal joint.", path);
  const hand: boolean = effector.type === "hand";
  const name: string = effector.type === "hand"
    ? handSite(side, effector.surface)
    : (effector.point ?? "sole") + (side === "left" ? "Left" : "Right");
  const site = context.rigs.get(row.performer)?.sites.get(name);
  if (!site || site.bone !== side + (hand ? "Hand" : "Foot"))
    return motionFailure("motion.strike", "reference", name, "a measured terminal contact",
      "The striking point is unavailable on the selected limb.", path);
  const frame = effector.type === "hand" && effector.surface === "wrist"
    ? { position: { x: 0, y: 0, z: 0 }, rotation: site.frame.rotation }
    : site.frame;
  return { success: true, value: { frame, alignment } };
}

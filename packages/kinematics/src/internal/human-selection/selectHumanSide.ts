import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanSelection } from "./IHumanSelection";

export function selectHumanSide(
  rule: Context.IData<IAutoMovieMotionHumanSideRule>,
  state: IHumanSelection,
  path: readonly string[],
): IAutoMovieResult<Side, Registry.IRelative<string>, null> {
  if (rule.type === "stance") {
    const lead: Side | undefined = state.stance?.(state.performer);
    if (lead === undefined) {
      if (rule.otherwise) return selectHumanSide(rule.otherwise, state, [...path, "otherwise"]);
      return motionFailure("motion.selection", "side", rule.foot, "a staggered stance or an explicit fallback side rule",
        "Both feet are level along the heading.", path);
    }
    return { success: true, value: rule.foot === "rear" ? (lead === "left" ? "right" : "left") : lead };
  }
  if (rule.type !== "dominant" && rule.type !== "holder")
    return motionFailure("motion.selection", "service", rule.type, "a resolved entry side",
      "This side needs additional placement or pose evidence.", path);
  const actor: string = rule.of ?? state.performer;
  const subject: IHumanSelection["performers"][number] | undefined = state.performers.find((p) => p.id === actor);
  if (!subject) return motionFailure("motion.selection", "participant", actor, "a placed performer",
    "The side rule names an absent performer.", [...path, "of"]);
  let side: Side;
  if (rule.type === "dominant") {
    // IAutoMovieMotionHumanPerformer.dominance defines both omissions.
    const dominance = subject.profile?.dominance;
    side = dominance?.[rule.limb] ?? dominance?.hand ?? "right";
  } else {
    if (!state.props.some((prop) => prop.id === rule.prop))
      return motionFailure("motion.selection", "participant", rule.prop, "a staged prop",
        "The holder rule names an absent prop.", [...path, "prop"]);
    const hands: ReturnType<IHumanSelection["hands"]> = state.hands(actor);
    const left: boolean = hands.left.has(rule.prop);
    if (left === hands.right.has(rule.prop)) {
      if (rule.otherwise) return selectHumanSide(rule.otherwise, state, [...path, "otherwise"]);
      return motionFailure("motion.selection", "side", rule.prop, "a single holding hand or an explicit side rule",
        left ? "Both hands hold this prop." : "Neither hand holds this prop.", path);
    }
    side = left ? "left" : "right";
  }
  return { success: true, value: rule.other ? (side === "left" ? "right" : "left") : side };
}

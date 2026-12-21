import {
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { resolveFrame } from "../human-action/resolveFrame";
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
  if (rule.type === "toward") {
    const actorRoot: Frame | undefined = state.entry?.(state.performer);
    if (!actorRoot) return motionFailure("motion.selection", "service", rule.type, "a resolved entry placement",
      "This side needs the entered placement.", path);
    const place = resolveFrame({ id: state.performer, root: actorRoot, bones: null, frames: [] }, rule.target, (id, site) => {
      const frame = (site === undefined ? state.entry?.(id) : undefined) ?? state.station?.(id, site);
      return frame ? { success: true, value: frame } : motionFailure("motion.selection", "reference", id,
        "a placed target", "The target is unavailable at entry.", path);
    });
    if (!place.success) return motionFailure("motion.selection", "reference", rule.type,
      "a resolved target at entry", place.errors[0]!.reason, [...path, "target"]);
    const local = Rigid.prepareLocalPoint(actorRoot)(place.value.position);
    if (!local.x || !Number.isFinite(local.x)) {
      return motionFailure("motion.selection", "side", rule.type, "an off-center target to choose a side",
        "The target has no finite lateral displacement.", path);
    }
    const toward: Side = local.x > 0 ? "left" : "right";
    return { success: true, value: rule.other ? (toward === "left" ? "right" : "left") : toward };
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

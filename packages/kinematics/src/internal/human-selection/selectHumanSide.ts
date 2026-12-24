import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
  AutoMovieHumanSide as Side,
} from "@automovie/interface";

import { armReachRadius } from "../human-action/armReachRadius";
import { resolveFrame } from "../human-action/resolveFrame";
import { handSite } from "../human-goals/handSite";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IHumanSelection } from "./IHumanSelection";

export function selectHumanSide(
  rule: Context.IData<IAutoMovieMotionHumanSideRule>,
  state: IHumanSelection,
  path: readonly string[],
): IAutoMovieResult<Side, Registry.IRelative<string>, null> {
  if (rule.type === "lifted") {
    if (!state.oneFooted) return motionFailure("motion.selection", "service", rule.type,
      "entered support contacts", "The bearing feet have not been measured.", path);
    if (!state.oneFooted(state.performer))
      return selectHumanSide(rule.otherwise, state, [...path, "otherwise"]);
    const lifted = state.stance?.(state.performer);
    if (!lifted) return motionFailure("motion.selection", "side", rule.type, "one lifted foot",
      "The lifted foot has no resolved side.", path);
    return {
      success: true,
      value: rule.other ? (lifted === "left" ? "right" : "left") : lifted,
    };
  }
  if (rule.type === "stance") {
    const lead: Side | undefined = state.stance?.(state.performer);
    if (lead === undefined) {
      if (rule.otherwise)
        return selectHumanSide(rule.otherwise, state, [...path, "otherwise"]);
      return motionFailure(
        "motion.selection",
        "side",
        rule.foot,
        "a staggered stance or an explicit fallback side rule",
        "Both feet are level along the heading.",
        path,
      );
    }
    return {
      success: true,
      value: rule.foot === "rear" ? (lead === "left" ? "right" : "left") : lead,
    };
  }
  if (rule.type === "toward" || rule.type === "strain") {
    const actorRoot: Frame | undefined = state.entry?.(state.performer);
    if (!actorRoot) return motionFailure("motion.selection", "service", rule.type, "a resolved entry placement",
      "This side needs the entered placement.", path);
    const locate = (target: Parameters<typeof resolveFrame>[1]) =>
      resolveFrame(
        { id: state.performer, root: actorRoot, bones: null, frames: [] },
        target,
        (id, site) => {
          const frame = (site === undefined ? state.entry?.(id) : undefined) ?? state.station?.(id, site);
          return frame
            ? { success: true, value: frame }
            : motionFailure(
                "motion.selection",
                "reference",
                id,
                "a placed target",
                "The target is unavailable at entry.",
                path,
              );
        },
      );
    if (rule.type === "strain") {
      const { goal, leftTarget } = rule.goal;
      const body = state.body?.();
      const bones = body?.bones;
      if (!body || !bones || goal.effector.type !== "hand")
        return motionFailure("motion.selection", "reference", rule.type, "two measured hand chains",
          "The strain comparison needs a hand goal and an entered arm pose.", path);
      const surface = goal.effector.surface ?? "palm";
      const right = locate(goal.target);
      const left = leftTarget ? locate(leftTarget) : right;
      if (!right.success || !left.success) return motionFailure("motion.selection", "reference", rule.type,
        "two resolved targets", "A hand target is unavailable at entry.", [...path, "goal"]);
      const remaining = (side: Side, frame: Frame): number | undefined => {
        const shoulder = bones[Index[`${side}UpperArm`]];
        const elbow = bones[Index[`${side}LowerArm`]];
        const wrist = bones[Index[`${side}Hand`]];
        const site = rigSite(body.rig, bones, handSite(side, surface));
        if (!shoulder || !elbow || !wrist || !site) return undefined;
        const material = Rigid.prepareRelative(Rigid.bone(wrist))(site);
        const placed = goal.offset
          ? Rigid.prepareCompose(frame)(goal.offset)
          : frame;
        const target = side === "left" && leftTarget ? leftTarget : goal.target;
        const align = goal.align ??
          (target.type === "site" ? "contact" : "frame");
        const oriented = align === "frame"
          ? placed
          : {
              ...placed,
              rotation: Q.multiply(placed.rotation, { x: 0, y: 0, z: 1, w: 0 }),
            };
        const point = surface === "wrist"
          ? placed.position
          : Rigid.prepareParent(material)(oriented).position;
        return armReachRadius(V.distance(shoulder.worldPosition, elbow.worldPosition),
          V.distance(elbow.worldPosition, wrist.worldPosition), goal.margin)
          - V.distance(Rigid.preparePoint(actorRoot)(shoulder.worldPosition), point);
      };
      const a = remaining("left", left.value);
      const b = remaining("right", right.value);
      // Reject arithmetic overflow in the remaining-reach difference.
      if (a === undefined || b === undefined || Math3.overflowsBinary64(a - b))
        return motionFailure("motion.selection", "reference", surface, "measured hand sites on both arms",
          "The requested surface has no comparable reach.", path);
      if (a !== b) return { success: true, value: a > b ? "left" : "right" };
      if (rule.otherwise)
        return selectHumanSide(rule.otherwise, state, [...path, "otherwise"]);
      return motionFailure(
        "motion.selection",
        "side",
        surface,
        "unequal reach or an explicit tie breaker",
        "Both hands have the same remaining reach.",
        path,
      );
    }
    const place = locate(rule.target);
    if (!place.success) return motionFailure("motion.selection", "reference", rule.type,
      "a resolved target at entry", place.errors[0]!.reason, [...path, "target"]);
    const local = Rigid.prepareLocalPoint(actorRoot)(place.value.position);
    // Reject arithmetic overflow when transforming the target into actor-local coordinates.
    if (!local.x || Math3.overflowsBinary64(local.x)) {
      return motionFailure(
        "motion.selection",
        "side",
        rule.type,
        "an off-center target to choose a side",
        "The target has no finite lateral displacement.",
        path,
      );
    }
    const toward: Side = local.x > 0 ? "left" : "right";
    return {
      success: true,
      value: rule.other ? (toward === "left" ? "right" : "left") : toward,
    };
  }
  if (rule.type !== "dominant" && rule.type !== "holder")
    return motionFailure("motion.selection", "service", rule.type, "a resolved entry side",
      "This side needs additional placement or pose evidence.", path);
  const actor: string = rule.of ?? state.performer;
  let subject: IHumanSelection["performers"][number] | undefined;
  for (let i = 0; i < state.performers.length; ++i)
    if (state.performers[i]!.id === actor) {
    subject =
      state.performers[i];
    break; }
  if (!subject) return motionFailure("motion.selection", "participant", actor, "a placed performer",
    "The side rule names an absent performer.", [...path, "of"]);
  let side: Side;
  if (rule.type === "dominant") {
    // IAutoMovieMotionHumanPerformer.dominance defines both omissions.
    const dominance = subject.profile?.dominance;
    side = dominance?.[rule.limb] ?? dominance?.hand ?? "right";
  } else {
    let staged = false;
    for (let i = 0; i < state.props.length; ++i)
      if (state.props[i]!.id === rule.prop) {
      staged = true;
      break; }
    if (!staged)
      return motionFailure("motion.selection", "participant", rule.prop, "a staged prop",
        "The holder rule names an absent prop.", [...path, "prop"]);
    const hands: ReturnType<IHumanSelection["hands"]> = state.hands(actor);
    const left: boolean = hands.left.has(rule.prop);
    if (left === hands.right.has(rule.prop)) {
      if (rule.otherwise)
        return selectHumanSide(rule.otherwise, state, [...path, "otherwise"]);
      return motionFailure(
        "motion.selection",
        "side",
        rule.prop,
        "a single holding hand or an explicit side rule",
        left ? "Both hands hold this prop." : "Neither hand holds this prop.",
        path,
      );
    }
    side = left ? "left" : "right";
  }
  return {
    success: true,
    value: rule.other ? (side === "left" ? "right" : "left") : side,
  };
}

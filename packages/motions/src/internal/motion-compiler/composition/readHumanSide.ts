import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanPerformerBinding } from "../../human-performance-reading/readHumanPerformerBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { reachSide } from "../../reach/reachSide";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";
import { prepareHumanFrameLocal } from "../../reference-frames/prepareHumanFrameLocal";
import { HUMAN_LEVEL_STANCE } from "./HUMAN_LEVEL_STANCE";

/**
 * Read the side a rule picks, once, as the action is entered.
 *
 * The operation `sided` and the phase lengths that depend on a side share this
 * reader, so one rule gives one side everywhere.
 *
 * @param context The performer and the entered state.
 * @param rule What decides the side.
 * @param path The rule's address, for the findings.
 * @returns The side, or the finding that keeps the rule from being read.
 */
export function readHumanSide(
  context: IAutoMovieMotionHumanActionContext,
  rule: IAutoMovieMotionHumanSideRule,
  path: string,
): IAutoMovieResult<AutoMovieHumanSide, IAutoMovieMotionError, null> {
  switch (rule.type) {
    case "stance": {
      const lead: AutoMovieHumanSide = leading(context);
      return picked(lead, rule.foot === "rear");
    }
    case "dominant": {
      const { of }: IAutoMovieMotionHumanSideRule.IDominant = rule;
      if (of === undefined || of === context.subject)
        return picked(context.dominance[rule.limb], rule.other);
      const other: ReturnType<typeof readHumanPerformerBinding> =
        readHumanPerformerBinding(context, of);
      if (!other.success) return other;
      return picked(other.value.dominance[rule.limb], rule.other);
    }
    case "holder": {
      const holds: Partial<Record<AutoMovieHumanSide, string>> =
        rule.of === undefined || rule.of === context.subject
          ? context.entry.holds
          : holding(context, rule.prop, rule.of);
      const left: boolean = holds.left === rule.prop;
      const right: boolean = holds.right === rule.prop;
      if (left === right && rule.otherwise !== undefined)
        return readHumanSide(context, rule.otherwise, `${path}.otherwise`);
      const side: AutoMovieHumanSide | undefined =
        left
          ? "left"
          : right
            ? "right"
            : undefined;
      if (side === undefined)
        return refuseHumanMotion({
          kind: "participant",
          axis: `${path}.prop`,
          value: rule.prop,
          reason: `neither hand of ${rule.of ?? context.subject} holds ${rule.prop} as the action is entered`,
          fix: "take the prop into a hand of the holder before the action",
        }, context.offset);
      return picked(side, rule.other);
    }
    case "incoming": {
      const placed: ReturnType<typeof context.action> = context.action(
        rule.against,
      );
      if (!placed.success) return placed;
      const { params, motion }: typeof placed.value = placed.value;
      const { at }: { at?: IAutoMovieMotionTarget } = params;
      if (at?.kind !== "person" || at.subject !== context.subject)
        return refuseHumanMotion({
          kind: "parameter",
          axis: `${path}.against`,
          value: rule.against,
          reason: "the other action strikes nothing of this performer",
          fix: "name the anchor of an action whose target is this performer",
        }, context.offset);
      if (/Left$/.test(at.region)) return picked("left", rule.other);
      if (/Right$/.test(at.region)) return picked("right", rule.other);
      // On a central region the opponent's left limb comes in on the right.
      const limb: AutoMovieHumanoidBone | undefined = motion.weapons[0]?.bone;
      return picked(limb?.startsWith("left") ? "right" : "left", rule.other);
    }
    case "lifted": {
      const { left, right }: typeof context.entry.feet = context.entry.feet;
      return left.planted === right.planted
        ? readHumanSide(context, rule.otherwise, `${path}.otherwise`)
        : picked(left.planted ? "right" : "left");
    }
    case "strain": {
      const chosen: ReturnType<typeof reachSide> = reachSide(
        context,
        rule.goal,
      );
      return chosen.success ? chosen : { ...chosen, value: null };
    }
    case "toward": {
      const target: ReturnType<
        ReturnType<ReturnType<typeof prepareHumanFrame>>["at"]
      > = prepareHumanFrame(context, rule.target)().at(0);
      if (!target.success) return target;
      const { root, yaw }: typeof context.entry.posture = context.entry.posture;
      const { x }: ReturnType<ReturnType<typeof prepareHumanFrameLocal>> =
        prepareHumanFrameLocal({ origin: root, yaw })(target.value.position);
      const side: AutoMovieHumanSide =
        x > 0
          ? "left"
          : x < 0
            ? "right"
            : context.dominance.hand;
      return picked(side, rule.other);
    }
  }
}

/** The picked side, or the one across from it. */
function picked(
  side: AutoMovieHumanSide,
  other: boolean = false,
): IAutoMovieResult.ISuccess<AutoMovieHumanSide, IAutoMovieMotionError> {
  return {
    success: true,
    value: other ? (side === "left" ? "right" : "left") : side,
  };
}

/** The hand of another person that the prop's displayed holder names. */
function holding(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "offset">,
  prop: string,
  of: string,
): Partial<Record<AutoMovieHumanSide, string>> {
  const holder: IAutoMovieMotionHumanPropReader.IHolder | undefined = context
    .prop(prop)
    .holderAt?.(context.offset);
  return holder?.subject === of ? { [holder.side]: prop } : {};
}

/** The foot that leads the entered stance. */
function leading(
  context: Pick<IAutoMovieMotionHumanActionContext, "entry" | "dominance">,
): AutoMovieHumanSide {
  const { feet, posture }: typeof context.entry = context.entry;
  if (feet.left.planted !== feet.right.planted)
    return feet.left.planted ? "right" : "left";
  const ahead: number = AutoMovieCoreVector3.dot(
    AutoMovieCoreVector3.subtract(feet.right.ankle, feet.left.ankle),
    AutoMovieCoreVector3.fromHeading(posture.yaw),
  );
  if (Math.abs(ahead) <= HUMAN_LEVEL_STANCE)
    return context.dominance.hand === "left" ? "right" : "left";
  return ahead > 0 ? "right" : "left";
}

import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanCustody as Custody,
  IAutoMovieMotionFrameTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { proficiencyShare } from "../human-selection/proficiencyShare";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { bindTool } from "./bindTool";
import type { IPreparedStrike } from "./IPreparedStrike";
import type { IStrikeLocator } from "./IStrikeLocator";
import type { IStrikePlan } from "./IStrikePlan";
import { prepareCovers } from "./prepareCovers";
import { strikeMaterial } from "./strikeMaterial";
import { strikePlan } from "./strikePlan";
import { strikeTrack } from "./strikeTrack";

export type { IStrikeLocator } from "./IStrikeLocator";
export type { IPreparedStrike } from "./IPreparedStrike";

/**
 * The share of its peak speed that a limb still has at contact: a lead straight
 * punch (Liu et al. 2022) and a roundhouse kick (Gavagan and Sayers 2017).
 */
const IMPACT = { Arm: 0.78, Leg: 0.55 } as const;

export function prepareStrike(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
): IAutoMovieResult<IPreparedStrike, IAutoMovieCompilerFinding, null> {
  const humans = snapshot.timing.humans ?? [];
  const covered = prepareCovers(humans, context);
  if (!covered.success) return covered;
  const arms: IGoalTrack[] = [];
  const pins: IBodyPin[] = [...covered.value.pins];
  const locators: IStrikeLocator[] = [];
  const consumed = new Set<IHumanAction.Part>(covered.value.consumed);
  /** Contact speed as the author states it, null for a delivery that sets its own. */
  function speedOf({ row }: IHumanAction, { speed, peak, limb }: IStrikePlan): number | null {
    if (speed !== undefined) return speed;
    if (!peak || !limb) return null;
    const profile = snapshot.performers.find(({ id }) => id === row.performer)?.profile?.proficiency;
    const { novice, elite, axis, key } = peak.range;
    const varied = row.variations.find((use) => use.key === key)?.value;
    const top: number = typeof varied === "number" ? varied
      : novice + (elite - novice) * (profile ? proficiencyShare(profile, axis ?? "speed") : 0.5);
    const part = limb.endsWith("Arm") ? "Arm" : "Leg";
    const share = peak.share ?? row.defaults.find((use) =>
      use.key === (part === "Arm" ? "strike.impactSpeed.arm" : "strike.impactSpeed.leg"))?.value;
    return top * (typeof share === "number" ? share : IMPACT[part]);
  }
  for (const human of humans) {
    const { row, parts } = human;
    if (!context.actors.has(row.performer)) continue;
    let tool: Custody.ITool | undefined;
    for (const part of parts) {
      if (part.type !== "custodyTool") continue;
      if (tool) return motionFailure("motion.strike", "conflict", row.action, "one wielded tool per occurrence",
        "The action does not identify a unique tool.", [row.action]);
      const bound = bindTool(context, row, part.props);
      if (!bound.success) return bound;
      tool = bound.value;
      consumed.add(part);
    }
    let struck: IAutoMovieMotionFrameTarget | undefined;
    let contact: number | undefined;
    let taken: true | undefined;
    let point: IStrikeLocator["point"];
    for (const part of parts) {
      if (part.type !== "strike" && part.type !== "reachStrike") continue;
      const request = strikePlan(row, part);
      if (!request.success) return request;
      const plan = request.value;
      consumed.add(part);
      if (plan.start > plan.end) continue;
      if (plan.taken && (plan.goal.effector.type !== "held" || !tool?.from || tool.prop !== plan.goal.effector.prop))
        return motionFailure("motion.strike", "reference", row.action, "the held blade and its working line",
          "The permitted parry has no wielded blade.", [row.action, "taken"]);
      const material = strikeMaterial(context, row, plan, tool, part.props.start);
      if (!material.success) return material;
      const track = strikeTrack(context, row, plan, material.value, speedOf(human, plan), covered.value.covers.get(part));
      if (!track.success) return track;
      if (track.value.type === "goal") arms.push(track.value.track);
      else pins.push(track.value.pin);
      // Only a blow that meets something leaves a struck target.
      if (plan.feint !== undefined || plan.extend || plan.contact > plan.end) continue;
      if (struck) return motionFailure("motion.strike", "conflict", row.action, "one landing per occurrence",
        "Multiple strikes leave the struck target ambiguous.", [row.action]);
      struck = plan.goal.target;
      contact = plan.contact;
      point = track.value.point;
      taken = plan.taken;
    }
    if (tool || struck) locators.push({ row, tool, struck, contact, taken, point });
  }
  return { success: true, value: { arms, pins, consumed, locators } };
}

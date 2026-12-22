import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanCustody as Custody,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBodyPin } from "../body-solve/IBodyPin";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { proficiencyShare } from "../human-selection/proficiencyShare";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IRefusal } from "../performance/IRefusal";
import type { IStage } from "../performance/IStage";
import { refuseAction } from "../performance/refuseAction";
import { bindTool } from "./bindTool";
import type { IPreparedStrike } from "./IPreparedStrike";
import type { IStrikeLocator } from "./IStrikeLocator";
import type { IStrikePlan } from "./IStrikePlan";
import type { IStrikeTrack } from "./IStrikeTrack";
import { prepareCovers } from "./prepareCovers";
import { strikeHabit } from "./strikeHabit";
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

type Blow = Extract<IHumanAction.Part, { type: "strike" | "reachStrike" }>;

/** What one action strikes with, or what is wrong in it. */
interface IDelivery {
  readonly errors: readonly IAutoMovieCompilerFinding[];
  readonly tracks: readonly IStrikeTrack[];
  readonly locators: readonly IStrikeLocator[];
}

/**
 * Prepare every blow, the covers that meet them and the tools that deliver them.
 *
 * An action is refused with all that is wrong in it and leaves nothing behind.
 */
export function prepareStrike(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
): IStage<IPreparedStrike> {
  const humans = snapshot.timing.humans ?? [];
  const offers = prepareCovers(humans, context);
  const covers = new Map([...offers.values()].flatMap(({ errors, guards }) =>
    errors.length ? [] : guards.map(({ blow, cover }) => [blow, cover] as const)));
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
  /** One blow, with the target that it leaves struck, or null where the action is cut before it. */
  function deliver(human: IHumanAction, part: Blow, tool: Custody.ITool | undefined):
  IAutoMovieResult<{ track: IStrikeTrack; locator: IStrikeLocator | null } | null, IAutoMovieCompilerFinding, null> {
    const { row } = human;
    const request = strikePlan(row, part);
    if (!request.success) return request;
    const plan = request.value;
    if (plan.start > plan.end) return { success: true, value: null };
    if (plan.taken && (plan.goal.effector.type !== "held" || !tool?.from || tool.prop !== plan.goal.effector.prop))
      return motionFailure("motion.strike", "reference", row.action, "the held blade and its working line",
        "The permitted parry has no wielded blade.", [row.action, "taken"]);
    const material = strikeMaterial(context, row, plan, tool, part.props.start);
    if (!material.success) return material;
    const habit = strikeHabit(snapshot, row, plan, part.props.time);
    if (!habit.success) return habit;
    const track = strikeTrack(context, row, plan, material.value,
      { ...habit.value, speed: speedOf(human, plan) }, covers.get(part));
    if (!track.success) return track;
    // Only a blow that meets something leaves a struck target.
    const lands: boolean = plan.feint === undefined && !plan.extend && plan.contact <= plan.end;
    return { success: true, value: { track: track.value, locator: lands ? { row, tool, struck: plan.goal.target,
      contact: plan.contact, taken: plan.taken, point: track.value.point } : null } };
  }
  function prepare(human: IHumanAction): IDelivery {
    const { row, parts } = human;
    const errors: IAutoMovieCompilerFinding[] = [...offers.get(human)?.errors ?? []];
    let tool: Custody.ITool | undefined;
    const tools = parts.filter((part) => part.type === "custodyTool");
    if (tools.length > 1)
      errors.push(...motionFailure("motion.strike", "conflict", row.action, "one wielded tool per occurrence",
        "The action does not identify a unique tool.", [row.action]).errors);
    else if (tools[0]) {
      const bound = bindTool(context, row, tools[0].props);
      if (bound.success) tool = bound.value;
      else errors.push(...bound.errors);
    }
    const blows = parts.filter((part) => part.type === "strike" || part.type === "reachStrike");
    const tracks: IStrikeTrack[] = [];
    const locators: IStrikeLocator[] = [];
    // A blow by a tool that is not bound fails for that reason alone.
    if (!tools.length || tool) for (const part of blows) {
      const blow = deliver(human, part, tool);
      if (!blow.success) errors.push(...blow.errors);
      else if (blow.value) {
        tracks.push(blow.value.track);
        if (blow.value.locator) locators.push(blow.value.locator);
      }
    }
    if (tool && !locators.length) locators.push({ row, tool });
    return { errors, tracks, locators };
  }
  const deliveries = new Map<IHumanAction, IDelivery>();
  const pending: IHumanAction[] = humans.filter(({ row }) => context.actors.has(row.performer));
  for (const human of pending) {
    const delivery = prepare(human);
    deliveries.set(human, delivery);
    if (delivery.errors.length) for (const { striker, blow } of offers.get(human)?.guards ?? []) {
      // The forearm of a refused action is not there, so the blow lands on the body behind it.
      if (covers.delete(blow) && deliveries.get(striker)?.errors.length === 0) pending.push(striker);
    }
  }
  const refusals: IRefusal[] = [];
  const arms: IGoalTrack[] = [];
  const pins: IBodyPin[] = [];
  const locators: IStrikeLocator[] = [];
  const consumed = new Set<IHumanAction.Part>();
  for (const [human, delivery] of deliveries) {
    const { errors, tracks } = delivery;
    if (errors.length) {
      refusals.push(refuseAction(human.row, errors));
      continue;
    }
    for (const { pin } of offers.get(human)?.guards ?? []) pins.push(pin);
    for (const track of tracks)
      if (track.type === "goal") arms.push(track.track);
      else pins.push(track.pin);
    locators.push(...delivery.locators);
    for (const part of human.parts)
      if (part.type === "offerLimb" || part.type === "custodyTool" || part.type === "strike" || part.type === "reachStrike")
        consumed.add(part);
  }
  return { refusals, value: { arms, pins, consumed, locators } };
}

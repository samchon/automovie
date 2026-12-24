import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryKinematicsOperations as Kinematics,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanAgainst,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IStrikePlan } from "../human-strike/IStrikePlan";
import { strikePlan } from "../human-strike/strikePlan";
import { motionFailure } from "../motion/motionFailure";
import type { IHumanSelection } from "./IHumanSelection";
import { enteredHands } from "./enteredHands";

export function humanAgainst(
  when: IAutoMovieMotionHumanAgainst,
  state: IHumanSelection,
  path: readonly string[],
): IAutoMovieResult<boolean, Registry.IRelative<string>, null> {
  const { performer, action } = when.against;
  function refuse(reason: string): ReturnType<typeof motionFailure> {
    return motionFailure(
      "motion.selection",
      "reference",
      action,
      "one matching placed action",
      reason,
      [...path, "against"],
    );
  }
  if (performer === state.performer)
    return refuse("The reference must name another performer.");
  const matches: readonly IHumanAction[] = state.against(when.against);
  const match: IHumanAction | undefined = matches[0];
  if (
    !match ||
    matches.length !== 1 ||
    match.row.performer !== performer ||
    match.row.action !== action
  )
    return refuse("The referenced occurrence is missing or ambiguous.");
  const { row, parts } = match;
  const tools = parts.filter((part) => part.type === "custodyTool");
  const tool = tools[0]?.props;
  if (when.type !== "strikes") {
    if (tools.length > 1) return refuse("The occurrence names multiple tools.");
    if (tool) {
      const hands: ReturnType<typeof enteredHands> = enteredHands(
        {
          props: state.props,
          previous: state.previous,
          start: row.entry,
        },
        performer,
      );
      const left: boolean = tool.side !== "right" && hands.left.has(tool.prop);
      const right: boolean = tool.side !== "left" && hands.right.has(tool.prop);
      if (left === right)
        return refuse("The tool has no unique matching grip at entry.");
    }
    if (when.type === "wields")
      return { success: true, value: tool !== undefined };
  }
  // Read the same retained contact as prepareStrike. Physical agreement
  // between a permitted take and its parry is checked later by admitTaken.
  let landing: IStrikePlan | undefined;
  for (const part of parts) {
    if (part.type !== "strike" && part.type !== "reachStrike") continue;
    const plan: ReturnType<typeof strikePlan> = strikePlan(row, part);
    if (!plan.success) return refuse(plan.errors[0]!.reason);
    if (plan.value.feint !== undefined || plan.value.contact > plan.value.end)
      continue;
    if (landing) return refuse("More than one strike lands in the occurrence.");
    landing = plan.value;
  }
  if (!landing) return refuse("The referenced attack has no retained landing.");
  const { effector, target } = landing.goal;
  if (when.type === "takes") {
    if (!tool?.from || effector.type !== "held" || effector.prop !== tool.prop)
      return refuse("The attack does not strike with its held blade.");
    return { success: true, value: landing.taken === true };
  }
  if ((target.type !== "site" &&
    target.type !== "link") || target.entity !== state.performer ||
      (target.type === "site" && (target.along ?? 0) !== 0))
    return refuse("The strike does not land on a named region of this performer.");
  const name: string = target.type === "site" ? target.site : target.link;
  const regions = Kinematics.HUMANOID_SURFACE_REGION_TABLE;
  const region = target.type === "site" && Object.hasOwn(regions, name)
    ? regions[name as AutoMovieHumanoidRegion]
    : undefined;
  const bone: string = (target.type === "site" ? state.siteBone?.(state.performer, name) : undefined)
    ?? region?.station.bone ?? name;
  if (!Object.hasOwn(Index, bone))
    return refuse("The struck region has no identified bone.");
  return { success: true, value: when.region === "head" ? bone === "head" :
    !bone.startsWith("left") && !bone.startsWith("right") && (region === undefined || region.direction.x === 0) };
}

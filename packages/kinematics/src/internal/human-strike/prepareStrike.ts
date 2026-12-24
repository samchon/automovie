import type {
  IAutoMovieMotionHumanCustody as Custody,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IPreparedStrike } from "./IPreparedStrike";
import type { IStrikeLocator } from "./IStrikeLocator";
import { bindTool } from "./bindTool";
import { prepareOfferBlocks } from "./prepareOfferBlocks";
import { strikeMaterial } from "./strikeMaterial";
import { strikePlan } from "./strikePlan";
import { strikeTrack } from "./strikeTrack";

export type { IPreparedStrike } from "./IPreparedStrike";
export type { IStrikeLocator } from "./IStrikeLocator";

export function prepareStrike(
  snapshot: IPerformanceSnapshot,
  context: IGoalContext,
): IAutoMovieResult<IPreparedStrike, IAutoMovieCompilerFinding, null> {
  const offers = prepareOfferBlocks(snapshot, context);
  if (!offers.success) return offers;
  const arms: IGoalTrack[] = [...offers.value.arms];
  const locators: IStrikeLocator[] = [];
  const consumed = new Set<IHumanAction.Part>(offers.value.consumed);
  for (const { row, parts } of snapshot.timing.humans ?? []) {
    if (!context.actors.has(row.performer)) continue;
    context.visit?.(row);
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
      if (
        plan.taken &&
        (plan.goal.effector.type !== "held" ||
        !tool?.from ||
        tool.prop !== plan.goal.effector.prop)
      )
        return motionFailure("motion.strike", "reference", row.action, "the held blade and its working line",
          "The permitted parry has no wielded blade.", [row.action, "taken"]);
      const material = strikeMaterial(
        context,
        row,
        plan,
        tool,
        part.props.start,
      );
      if (!material.success) return material;
      const track = strikeTrack(
        context,
        row,
        plan,
        material.value,
        offers.value.blocks.get(part),
      );
      if (!track.success) return track;
      arms.push(track.value.track);
      if (plan.feint !== undefined || plan.contact > plan.end) continue;
      if (struck) return motionFailure("motion.strike", "conflict", row.action, "one landing per occurrence",
        "Multiple strikes leave the struck target ambiguous.", [row.action]);
      struck = plan.goal.target;
      contact = plan.contact;
      point = track.value.point;
      taken = plan.taken;
    }
    if (tool || struck)
      locators.push({ row, tool, struck, contact, taken, point });
  }
  return { success: true, value: { arms, consumed, locators } };
}

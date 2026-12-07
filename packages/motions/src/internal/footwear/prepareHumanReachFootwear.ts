import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { mapHumanActionPlan } from "../action-preparation/mapHumanActionPlan";
import type { HumanThreadInput } from "../apparel/overhead/HumanThreadInput";
import type { IHumanThreadMeasure } from "../apparel/overhead/IHumanThreadMeasure";
import { readHumanReachFootwear } from "./readHumanReachFootwear";
import { wardrobeFoot } from "./wardrobeFoot";

/**
 * Place the seated footwear planner's stop intervals on the caller's clock.
 *
 * The hand fits the placed support clock: it stops at the opening and clears
 * at the custody transfer.
 */
export function prepareHumanReachFootwear(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
  clock: IHumanThreadMeasure,
): IAutoMovieMotionHumanActionPlan {
  if (clock.clear >= clock.end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "times",
      value: clock.clear,
      reason: "the raised foot still needs time to lower after the passage",
      fix: "place clear before the end of the action",
    });
  const plan: IAutoMovieMotionHumanActionPlan = wardrobeFoot(
    ...readHumanReachFootwear(context, props),
    clock,
  );
  return mapHumanActionPlan(plan, (plan) => ({
    ...plan,
    events: plan.events.map((key) => {
      switch (key.name) {
        case "footwearOpening":
          return { ...key, name: "opening" };
        case "footwearClear":
        case "footwearWorn":
          return { ...key, name: "clear" };
        default:
          return key;
      }
    }),
  }));
}

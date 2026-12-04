import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";

import { mapHumanActionPlan } from "../../internal/action-preparation/mapHumanActionPlan";
import { wardrobeFoot } from "../../internal/footwear/wardrobeFoot";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { HumanThreadInput } from "../../internal/apparel/overhead/HumanThreadInput";
import type { IHumanThreadMeasure } from "../../internal/apparel/overhead/IHumanThreadMeasure";
import { readHumanReachFootwear as footwear } from "./readHumanReachFootwear";

/**
 * Place the seated footwear planner's stop intervals on the caller's clock.
 *
 * Source: packages/motions/src/dressing/internal/wardrobeFoot.ts and
 * wardrobeFootPassage.ts at eb9a001caed3a263b994c92a27c0cd49d8ac988f.
 * Fit the hand on the placed support clock, retaining the stop at the opening
 * and clear at the custody transfer.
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
    ...footwear(context, props),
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

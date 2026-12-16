import type {
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { baseSupport } from "../../base/baseSupport";
import { fitMotionDuration } from "./fitMotionDuration";
import type { IFittedStepBinding } from "./IFittedStepBinding";
import type { IFittedStepCuts } from "./IFittedStepCuts";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the support result and its own clock to the admitted publication path. */
export function fitMotionSupport(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["support"],
  cuts: IFittedStepCuts<"support">,
): ReturnType<typeof compose> {
  const fit: ReturnType<typeof baseSupport> = baseSupport(context, request);
  return fitMotionDuration<NonNullable<typeof fit.value>>(compose, context, "support", fit,
    (value: NonNullable<typeof fit.value>): number | undefined => value.end,
    (value: NonNullable<typeof fit.value>): IFittedStepBinding => {
      const yields: AutoMovieMotionHumanChannelClaim[] = ["head"];
      let left: boolean = false;
      let right: boolean = false;
      for (const { part } of value.contacts) {
        if (part === "leftHand") left = true;
        else if (part === "rightHand") right = true;
        if (left && right) break;
      }
      if (!left) yields.push("leftArm", "leftHand");
      if (!right) yields.push("rightArm", "rightHand");
      return { base: value, yields, balance: cuts.balance, ...(fit.success && { interrupts: cuts.interrupts }) };
    },
  );
}

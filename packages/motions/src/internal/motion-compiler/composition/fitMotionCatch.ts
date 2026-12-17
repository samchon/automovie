import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
} from "@automovie/interface";

import { prepareHumanPairedIntercept } from "../../action-preparation/prepareHumanPairedIntercept";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { interceptPrepareSingle } from "../../intercept/interceptPrepareSingle";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Bind the catch outcome and its realized clock in native diagnostic order. */
export function fitMotionCatch(
  compose: IHumanCompositionPlan<string, never>["prepare"],
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests["catch"],
): ReturnType<typeof compose> {
  const received: ReturnType<typeof prepareHumanPairedIntercept> | ReturnType<typeof interceptPrepareSingle> =
    request.type === "paired"
      ? prepareHumanPairedIntercept(context, request.props)
      : interceptPrepareSingle(context, request.props);
  if (received.value === null) return noHumanMotionValue(received);
  const { phases, base }: typeof received.value = received.value;
  const part: IAutoMovieMotionHumanAuthoring.IPartOutcome = received.success
    ? received.value.part
    : {
        success: false,
        value: "part" in received.value ? received.value.part : null,
        errors: received.errors,
      };
  return withContactWarnings(compose(context, {
    clocks: [phases], parts: [base], tails: [[part]],
    ...(received.success && { interrupts: request.interrupts, accepts: request.accepts }),
  }), received);
}

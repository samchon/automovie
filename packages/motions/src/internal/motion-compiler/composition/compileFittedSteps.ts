import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
} from "@automovie/interface";

import type { IFittedStepCuts } from "./IFittedStepCuts";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { compileFittedPublication } from "./compileFittedPublication";
import { fittedStepOwners } from "./fittedStepOwners";

/**
 * Select the native source once. A fit without a playable result cannot
 * reach the lazy composition. Bind the clock and support from the same
 * occurrence and leave all live parameters out of the retained declaration.
 */
export function compileFittedSteps<Kind extends keyof IFittedStepRequests>(
  kind: Kind,
  policy: IAutoMovieMotionHumanComposition["policy"],
): (
  context: IAutoMovieMotionHumanActionContext,
  request: IFittedStepRequests[Kind],
  cuts: IFittedStepCuts<Kind>,
) => ReturnType<IHumanCompositionPlan<string, never>["prepare"]> {
  const { fit, timing, tail, overlay: overlap }: (typeof fittedStepOwners)[Kind] = fittedStepOwners[kind];
  const compose: IHumanCompositionPlan<string, never>["prepare"] =
    compileFittedPublication(timing, tail, policy);
  if (overlap === "carrier") {
    let overlay: typeof compose | undefined;
    const activate: typeof compose = (
      receiver: IAutoMovieMotionHumanActionContext,
      binding?: IAutoMovieMotionHumanBinding,
    ): ReturnType<typeof compose> => {
      if (receiver.carrier === undefined) return compose(receiver, binding);
      overlay ??=
        compileFittedPublication(timing, tail, { ...policy, overlay: true });
      return overlay(receiver, binding);
    };
    return (
      context: IAutoMovieMotionHumanActionContext,
      request: IFittedStepRequests[Kind],
      cuts: IFittedStepCuts<Kind>,
    ): ReturnType<typeof compose> => fit(activate, context, request, cuts);
  }
  return (
    context: IAutoMovieMotionHumanActionContext,
    request: IFittedStepRequests[Kind],
    cuts: IFittedStepCuts<Kind>,
  ): ReturnType<typeof compose> => fit(compose, context, request, cuts);
}

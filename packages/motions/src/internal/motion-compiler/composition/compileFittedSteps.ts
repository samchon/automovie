import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
} from "@automovie/interface";

import { prepareHumanBaseOnly } from "../../part-composition/prepareHumanBaseOnly";
import { prepareHumanBaseWithTail } from "../../part-composition/prepareHumanBaseWithTail";
import { prepareBuiltinMotion } from "../prepareBuiltinMotion";
import { compileHumanComposition } from "./compileHumanComposition";
import { fittedStepOwners } from "./fittedStepOwners";
import type { IFittedStepCuts } from "./IFittedStepCuts";
import type { IFittedStepRequests } from "./IFittedStepRequests";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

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
  const layers: Pick<IAutoMovieMotionHumanComposition, "timing" | "base" | "parts" | "tail"> = {
    timing: { type: timing, index: 0 },
    base: { type: "prepared", index: 0 },
    parts: [],
    ...(tail !== undefined && { tail: { type: tail, index: 0 } }),
  };
  const compose: IHumanCompositionPlan<string, never>["prepare"] = prepareBuiltinMotion<string>(
    (): IHumanCompositionPlan<string, never>["prepare"] => {
      if (timing === "prepared" && Object.keys(policy).length === 0)
        return tail === undefined ? prepareHumanBaseOnly : prepareHumanBaseWithTail;
      return compileHumanComposition<string>({ type: "human", ...layers, policy });
    },
  );
  if (overlap === "carrier") {
    const overlay: IHumanCompositionPlan<string, never>["prepare"] = prepareBuiltinMotion<string>(
      (): IHumanCompositionPlan<string, never>["prepare"] => compileHumanComposition<string>({
        type: "human", ...layers,
        policy: { ...policy, overlay: true },
      }),
    );
    const activate: typeof compose = (
      receiver: IAutoMovieMotionHumanActionContext,
      binding?: IAutoMovieMotionHumanBinding,
    ): ReturnType<typeof compose> =>
      (receiver.carrier === undefined ? compose : overlay)(receiver, binding);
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

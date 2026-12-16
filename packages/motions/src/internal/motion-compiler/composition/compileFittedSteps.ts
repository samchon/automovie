import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
} from "@automovie/interface";

import { prepareBuiltinMotion } from "../prepareBuiltinMotion";
import { compileHumanComposition } from "./compileHumanComposition";
import { fittedStepOwners } from "./fittedStepOwners";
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
  cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
) => ReturnType<IHumanCompositionPlan<string, never>["prepare"]> {
  const fit: (typeof fittedStepOwners)[Kind] = fittedStepOwners[kind];
  const supported: boolean = kind === "walk" || kind === "approach" || kind === "operate";
  const compose: IHumanCompositionPlan<string, never>["prepare"] = prepareBuiltinMotion<string>(
    (): IHumanCompositionPlan<string, never>["prepare"] => compileHumanComposition<string>({
      type: "human",
      timing: { type: supported ? "supported" : "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      policy,
    }),
  );
  return (
    context: IAutoMovieMotionHumanActionContext,
    request: IFittedStepRequests[Kind],
    cuts: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "yields" | "balance">,
  ): ReturnType<typeof compose> => fit(compose, context, request, cuts);
}

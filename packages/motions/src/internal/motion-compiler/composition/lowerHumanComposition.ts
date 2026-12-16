import type { IAutoMovieMotionHumanComposition } from "@automovie/interface";

import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import type { IHumanCompositionSignature } from "./IHumanCompositionSignature";
import { describeHumanComposition } from "./describeHumanComposition";
import { prepareHumanComposition } from "./prepareHumanComposition";

/**
 * Lower an admitted snapshot into its local value and effect dependencies.
 * All outcomes feed composition, including suffix diagnostics. The direct
 * execution order already respects every edge and needs no second sort.
 */
export function lowerHumanComposition<Phase extends string, Alias extends string>(
  program: IAutoMovieMotionHumanComposition<Phase, Alias>,
  bindSupportedEnds: boolean = false,
): IHumanCompositionPlan<Phase, Alias> {
  let signatures: readonly IHumanCompositionSignature[] | undefined;
  let prepare: IHumanCompositionPlan<Phase, Alias>["prepare"] | undefined;
  return {
    // A dormant choice arm needs neither part readers nor a policy copier.
    get prepare(): IHumanCompositionPlan<Phase, Alias>["prepare"] {
      prepare ??= prepareHumanComposition(program, bindSupportedEnds);
      return prepare;
    },
    get signatures(): readonly IHumanCompositionSignature[] {
      signatures ??= describeHumanComposition(program, bindSupportedEnds);
      return signatures;
    },
  };
}

import type { IAutoMovieMotionHumanComposition } from "@automovie/interface";

import { prepareBuiltinMotion } from "../prepareBuiltinMotion";
import { compileHumanComposition } from "./compileHumanComposition";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";

/** Share one reduced clock declaration across all producers with the same base, layers and policy. */
export function compileMotionSummary(
  layers: "base" | "tail",
  policy: IAutoMovieMotionHumanComposition["policy"],
): IHumanCompositionPlan<string, never>["prepare"] {
  return prepareBuiltinMotion<string>(() =>
    compileHumanComposition<string>({
      type: "human",
      timing: { type: "summary", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      ...(layers === "tail" && { tail: { type: "prepared", index: 0 } }),
      policy,
    }),
  );
}

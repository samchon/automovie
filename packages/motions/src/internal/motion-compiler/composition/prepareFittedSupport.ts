import { prepareBuiltinMotion } from "../prepareBuiltinMotion";
import type { IHumanCompositionPlan } from "./IHumanCompositionPlan";
import { compileHumanComposition } from "./compileHumanComposition";

/** A refused support retains only its own interval, before any bound policy. */
export const prepareFittedSupport: IHumanCompositionPlan<string, never>["prepare"] =
  prepareBuiltinMotion<string>(() =>
    compileHumanComposition<string>({
      type: "human",
      timing: { type: "supported", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      policy: {},
    }),
  );

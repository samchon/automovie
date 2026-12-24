import type { IStagedCase } from "./IStagedCase";
import { barCases } from "./barCases";
import { barbellCases } from "./barbellCases";
import { benchSetCases } from "./benchSetCases";
import { matCases } from "./matCases";
import { trunkHoldCases } from "./trunkHoldCases";

/** Exercises, sports and fights. */
export function activityCases(): readonly IStagedCase[] {
  return [...matCases(), ...trunkHoldCases(), ...barCases(), ...barbellCases(), ...benchSetCases()];
}

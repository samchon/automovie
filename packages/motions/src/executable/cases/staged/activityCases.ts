import type { IStagedCase } from "./IStagedCase";
import { matCases } from "./matCases";

/** Exercises, sports and fights. */
export function activityCases(): readonly IStagedCase[] {
  return [...matCases()];
}

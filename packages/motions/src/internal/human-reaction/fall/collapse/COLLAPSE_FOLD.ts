import type { CollapsePlan } from "./CollapsePlan";
import { declareCollapse } from "./declareCollapse";

/** The in-place fold without a sag. */
export const COLLAPSE_FOLD: CollapsePlan = declareCollapse(
  false,
  false,
  "poseKeys",
);

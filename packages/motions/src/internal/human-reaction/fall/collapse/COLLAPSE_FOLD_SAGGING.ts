import type { CollapsePlan } from "./CollapsePlan";
import { declareCollapse } from "./declareCollapse";

/** The in-place fold after a sag. */
export const COLLAPSE_FOLD_SAGGING: CollapsePlan = declareCollapse(
  false,
  true,
  "poseKeys",
);

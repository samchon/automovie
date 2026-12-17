import type { CollapsePlan } from "./CollapsePlan";
import { declareCollapse } from "./declareCollapse";

/** The braced fall after a sag. */
export const COLLAPSE_FALL_SAGGING_BRACED: CollapsePlan = declareCollapse(
  true,
  true,
  "add",
);

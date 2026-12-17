import type { CollapsePlan } from "./CollapsePlan";
import { declareCollapse } from "./declareCollapse";

/** The braced fall without a sag. */
export const COLLAPSE_FALL_BRACED: CollapsePlan = declareCollapse(
  true,
  false,
  "add",
);

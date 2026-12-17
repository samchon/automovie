import type { CollapsePlan } from "./CollapsePlan";
import { declareCollapse } from "./declareCollapse";

/** The limp fall after a sag. */
export const COLLAPSE_FALL_SAGGING: CollapsePlan = declareCollapse(
  true,
  true,
  null,
);

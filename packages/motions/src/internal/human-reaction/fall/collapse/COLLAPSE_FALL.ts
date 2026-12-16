import type { CollapsePlan } from "./CollapsePlan";
import { declareCollapse } from "./declareCollapse";

/** The limp fall without a sag. */
export const COLLAPSE_FALL: CollapsePlan = declareCollapse(true, false, null);

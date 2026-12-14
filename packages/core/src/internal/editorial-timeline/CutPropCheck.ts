import type { ICutPropCompareCheck } from "./ICutPropCompareCheck";
import type { ICutPropViolationsCheck } from "./ICutPropViolationsCheck";

/** One plan item in original order, ready to compare or report. */
export type CutPropCheck = ICutPropCompareCheck | ICutPropViolationsCheck;

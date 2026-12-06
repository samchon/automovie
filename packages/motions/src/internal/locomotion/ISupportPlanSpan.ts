import type { ISupportPlanKey } from "../support-contacts/ISupportPlanKey";

/**
 * A support interval's two keys.
 */
export interface ISupportPlanSpan {
  a: ISupportPlanKey;
  b: ISupportPlanKey;
}

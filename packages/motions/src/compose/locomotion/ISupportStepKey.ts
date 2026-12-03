import type { ISupportPlanKey } from "./ISupportPlanKey";
import type { SupportStepLocated } from "./SupportStepLocated";

/*
 * A key whose places read the last floor places.
 */
export interface ISupportStepKey extends Omit<ISupportPlanKey, "place"> {
  /*
   * The contact positions used to form this key's goals.
   */
  located: SupportStepLocated;
}

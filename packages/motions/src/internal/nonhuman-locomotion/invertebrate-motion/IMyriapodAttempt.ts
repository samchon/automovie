import type { IMyriapodPlan } from "./IMyriapodPlan";

/** Each reader remains available when only the other failed. */
export interface IMyriapodAttempt {
  body: IMyriapodPlan["body"] | null;
  stride: IMyriapodPlan["stride"] | null;
}

import type { IGaitBody } from "../../human-gait/IGaitBody";

/** An adult of 1.75 m in round numbers, for closed-form checks. */
export const GAIT_BODY: IGaitBody = {
  hipHeight: 0.93,
  centreHeight: 0.98,
  soleLength: 0.27,
  soleBreadth: 0.1,
  spacing: 0.2,
  toeOut: 7,
  root: { x: 0, y: 0.95, z: -0.05 },
};

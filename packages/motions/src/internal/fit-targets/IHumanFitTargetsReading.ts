import type { IHumanBodyFitRowsReading } from "../../internal/body-fit/IHumanBodyFitRowsReading";

/**
 * What the target rows read of a body reading: each target's effector point
 * and turn, and the posed bones a moving goal frame rides.
 */
export type IHumanFitTargetsReading = Pick<
  IHumanBodyFitRowsReading,
  "points" | "turns" | "bones"
>;

import type { IHumanBodyFitRowsStep } from "../../internal/body-fit/IHumanBodyFitRowsStep";
import type { IHumanFitTargetsReading } from "./IHumanFitTargetsReading";

/**
 * What the target rows read of a step: its reading, the variables' motions
 * and units, the variable domain, the goals and the floor's price.
 */
export type IHumanFitTargetsStep = Pick<
  IHumanBodyFitRowsStep,
  "motions" | "units" | "index" | "targets" | "price"
> & {
  /**
   * The reading the step starts from.
   */
  at: IHumanFitTargetsReading;
};

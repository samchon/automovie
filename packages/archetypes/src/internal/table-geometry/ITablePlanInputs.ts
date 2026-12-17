import type { ITableTopFace } from "./ITableTopFace";

/** Selected stock and admitted dimensions in metres, plus total kilograms. */
export interface ITablePlanInputs extends ITableTopFace {
  readonly mass: number;
}

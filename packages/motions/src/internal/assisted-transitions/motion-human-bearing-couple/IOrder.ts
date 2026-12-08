import type { IInstant } from "./IInstant";

/**
 * Two of the window's instants that must come in order.
 */
export interface IOrder {
  axis: "reach" | "to" | "back";
  value: number;
  before: IInstant;
  after: IInstant;
  equal: boolean;
}

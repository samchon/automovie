import type { IPhysicalWorldBalanceDisturbanceSpan } from "./IPhysicalWorldBalanceDisturbanceSpan";

/** A substep's disturbance, present only on a push's first read. */
export interface IPhysicalWorldBalanceDisturbance {
  disturbance?: IPhysicalWorldBalanceDisturbanceSpan;
}

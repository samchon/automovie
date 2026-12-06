import type { ILeggedTableSlot } from "../leggedTable-operations/ILeggedTableSlot";

/** A change in progress: the feet's old places and their new touchdowns. */
export interface ILeggedStrideBlend {
  start: number;
  strides: number;
  from: ILeggedTableSlot[];
  to: number[];
}

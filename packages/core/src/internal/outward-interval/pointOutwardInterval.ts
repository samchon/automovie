import type { IOutwardInterval } from "./IOutwardInterval";
import { encloseOutwardInterval } from "./encloseOutwardInterval";

/** Enclose a literal value, exact input data for an enclosure proof. */
export function pointOutwardInterval(value: number): IOutwardInterval {
  return encloseOutwardInterval(value, value);
}

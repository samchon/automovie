import type { IDoubleScullWork } from "./IDoubleScullWork";

/**
 * The two sides' heights of work above the seat, metres: 0.14 to 0.18 m in a
 * sculling shell, one side 1 to 2 cm higher so the crossing handles pass one
 * over the other (Nolte, Rowing Faster, 2nd ed., 2011, rigging; FISA rigging
 * charts).
 */
export const DOUBLE_SCULL_WORK: Readonly<IDoubleScullWork> = {
  high: 0.17,
  low: 0.155,
};

import type { ICrutchShape } from "./ICrutchShape";

/**
 * Visual simplifications for the shaft, tip and cuff section, in metres.
 */
export const CRUTCH_SHAPE: Readonly<ICrutchShape> = {
  shaft: 0.011,
  baseRadius: 0.023,
  baseHeight: 0.037,
  cuffSection: 0.007,
  topSetback: 0.06,
};

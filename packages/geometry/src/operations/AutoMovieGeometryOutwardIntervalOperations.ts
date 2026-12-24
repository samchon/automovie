import type { IOutwardInterval as internalIOutwardInterval } from "../internal/outward-interval/IOutwardInterval";
import { addOutwardIntervals as internalAddOutwardIntervals } from "../internal/outward-interval/addOutwardIntervals";
import { divideOutwardIntervals as internalDivideOutwardIntervals } from "../internal/outward-interval/divideOutwardIntervals";
import { encloseOutwardInterval as internalEncloseOutwardInterval } from "../internal/outward-interval/encloseOutwardInterval";
import { multiplyOutwardIntervals as internalMultiplyOutwardIntervals } from "../internal/outward-interval/multiplyOutwardIntervals";
import { pointOutwardInterval as internalPointOutwardInterval } from "../internal/outward-interval/pointOutwardInterval";

/** Shared outward interval operations. */
export namespace AutoMovieGeometryOutwardIntervalOperations {
  export const addOutwardIntervals = internalAddOutwardIntervals;
  export const divideOutwardIntervals = internalDivideOutwardIntervals;
  export const encloseOutwardInterval = internalEncloseOutwardInterval;
  export type IOutwardInterval = internalIOutwardInterval;
  export const multiplyOutwardIntervals = internalMultiplyOutwardIntervals;
  export const pointOutwardInterval = internalPointOutwardInterval;
}

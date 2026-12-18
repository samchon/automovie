import type { IFlightTetherState } from "./IFlightTetherState";

/** A tether state reader from a start second. */
export interface IFlightTetherSpan {
  start: number;
  read: (t: number) => IFlightTetherState;
}

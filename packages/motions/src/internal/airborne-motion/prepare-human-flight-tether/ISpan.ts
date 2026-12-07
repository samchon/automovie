import type { IState as IPrepareHumanFlightTetherState } from "./IState";

/** A tether state reader from a start second. */
export interface ISpan {
  start: number;
  read: (t: number) => IPrepareHumanFlightTetherState;
}

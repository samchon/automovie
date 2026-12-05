import type { IState as IPrepareHumanFlightTetherState } from "./IState";

export interface ISpan {
  start: number;
  read: (t: number) => IPrepareHumanFlightTetherState;
}

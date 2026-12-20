import type { ITrafficChange } from "./ITrafficChange";

export interface IChoice {
  readonly change: ITrafficChange;
  readonly event: "changeLeft" | "changeRight";
  readonly gain: number;
}

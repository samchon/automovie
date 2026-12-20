import type { ITrafficChange } from "./ITrafficChange";

export interface ITrafficKey {
  readonly time: number;
  readonly lane: number;
  readonly distance: number;
  readonly speed: number;
  readonly change?: ITrafficChange;
}

import type { IRoundState } from "./IRoundState";

export interface IContactProbe {
  readonly time: number;
  readonly state: IRoundState;
  readonly lower: number;
}

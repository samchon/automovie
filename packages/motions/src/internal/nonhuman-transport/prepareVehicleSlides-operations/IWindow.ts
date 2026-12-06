import type { IFrame } from "./IFrame";

export interface IWindow {
  from: number;
  to: number;
  locked: boolean;
  at(distance: number): IFrame;
}

import type { IWindow } from "./IWindow";

/** The action's end and both swings on its clock. */
export interface IClock {
  duration: number;
  leading: IWindow;
  trailing: IWindow;
}

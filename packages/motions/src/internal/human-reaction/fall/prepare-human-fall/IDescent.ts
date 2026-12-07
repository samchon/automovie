import type { IState } from "./IState";

/** A fall's descent and the second it ends. */
export interface IDescent {
  end: number;
  at: (t: number) => IState;
}

import type { IState as IPrepareHumanFallState } from "./IState";

/** A fall's descent and the second it ends. */
export interface IDescent {
  end: number;
  at: (t: number) => IPrepareHumanFallState;
}

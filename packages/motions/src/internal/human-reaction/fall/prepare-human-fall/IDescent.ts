import type { IState as IPrepareHumanFallState } from "./IState";

export interface IDescent {
  end: number;
  at: (t: number) => IPrepareHumanFallState;
}

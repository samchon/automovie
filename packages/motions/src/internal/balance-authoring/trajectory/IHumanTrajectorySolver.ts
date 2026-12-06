import type { IHumanTrajectorySpan } from "./IHumanTrajectorySpan";

export interface IHumanTrajectorySolver {
  prepare: (span: IHumanTrajectorySpan, last?: number) => (t: number) => number;
  end: (span: IHumanTrajectorySpan) => number;
}

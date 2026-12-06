import type { Trajectory } from "./Trajectory";

export type Solver = (
  start: number,
  end: number,
  startPosition: number,
  through: number,
) => Trajectory;

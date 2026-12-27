import type { IPoseProblem } from "./IPoseProblem";

/** Whether somebody asks for what a rank holds, so that a miss of it is told. */
export function isWished({ phase, rank }: IPoseProblem.IRank): boolean {
  return phase === 1 || (phase === 2 && rank === 0);
}

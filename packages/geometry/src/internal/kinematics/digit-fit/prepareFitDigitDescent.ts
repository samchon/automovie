import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

import { prepareDescendDigitTasks } from "./prepareDescendDigitTasks";

export function prepareFitDigitDescent(
  n: number,
  props: Omit<IAutoMovieFitDigitDescent.IProps, "start">,
): (start: readonly number[]) => number[] {
  const {
    project,
    step,
    skipFinalJacobian,
    ...rest
  } = props;
  const descend: ReturnType<typeof prepareDescendDigitTasks> =
    prepareDescendDigitTasks(n, project, step);
  return (start: readonly number[]): number[] =>
    descend({
      ...rest,
      start,
      skipFinalJacobian: skipFinalJacobian ?? true,
    }).values;
}

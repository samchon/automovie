import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

import { prepareDescendDigitTasks } from "../kinematics/digit-fit/prepareDescendDigitTasks";

export function prepareFitDigitDescent(
  n: number,
  props: Omit<IAutoMovieFitDigitDescent.IProps, "start">,
): (start: readonly number[]) => number[] {
  const { read, project, step, tolerance, jacobian } = props;
  const descend: ReturnType<typeof prepareDescendDigitTasks> =
    prepareDescendDigitTasks(n, project, step);
  return (start: readonly number[]): number[] =>
    descend({
      start,
      read,
      tolerance,
      ...(jacobian ? { jacobian } : {}),
    }).values;
}

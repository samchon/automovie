import type { IAutoMovieFitDigitDescent } from "@automovie/interface";

import { prepareDescendDigitTasks } from "../kinematics/digit-fit/prepareDescendDigitTasks";

export function prepareFitDigitDescent(
  n: number,
  props: Omit<IAutoMovieFitDigitDescent.IProps, "start">,
): (start: readonly number[]) => number[] {
  const {
    read,
    project,
    step,
    tolerance,
    jacobian,
    stopAtTolerance,
    admitted,
    maxIterations,
    functionTolerance,
    skipFinalJacobian,
  } = props;
  const descend: ReturnType<typeof prepareDescendDigitTasks> =
    prepareDescendDigitTasks(n, project, step);
  return (start: readonly number[]): number[] =>
    descend({
      start,
      read,
      tolerance,
      skipFinalJacobian: skipFinalJacobian ?? true,
      ...(props.projectCoordinate ? { projectCoordinate: props.projectCoordinate } : {}),
      ...(stopAtTolerance === true ? { stopAtTolerance } : {}),
      ...(admitted ? { admitted } : {}),
      ...(maxIterations !== undefined ? { maxIterations } : {}),
      ...(functionTolerance !== undefined ? { functionTolerance } : {}),
      ...(jacobian ? { jacobian } : {}),
    }).values;
}

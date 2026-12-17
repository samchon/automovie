import type { IHumanPathControlled } from "./IHumanPathControlled";
import type { IHumanPathParameterizationProblem } from "./IHumanPathParameterizationProblem";
import type { IHumanPathParameterizationResult } from "./IHumanPathParameterizationResult";
import { controlHumanPath } from "./controlHumanPath";
import { traverseHumanPath } from "./traverseHumanPath";

/**
 * Time-optimal path parameterization by reachability analysis, TOPP-RA (Pham
 * and Pham 2018, "A new approach to time-optimal path parameterization based on
 * reachability analysis", IEEE T-RO 34(3):645): the backward pass of
 * `controlHumanPath`, then the greedy forward pass of `traverseHumanPath`, as
 * `computePathParametrization` (cpp/src/toppra/algorithm.cpp) of
 * github.com/hungpham2511/toppra at 8a2a9252e42089f1082d8d5d69b9852f32d0b338
 * (MIT, Copyright (c) 2017 Hung Pham) runs them.
 *
 * The path is given at its gridpoints as each coordinate's first and second
 * derivative by the path parameter `s`. The variables of each stage are the
 * path acceleration `u` and the squared path velocity `x`. The path is fixed
 * (section II), so a constraint reads the path at `s` alone.
 *
 * @throws When a velocity constraint bounds a quantity that does not move away
 *   from zero, or the gridpoints do not increase.
 */
export function parametrizeHumanPath(
  problem: IHumanPathParameterizationProblem,
): IHumanPathParameterizationResult {
  const path: IHumanPathControlled = controlHumanPath(problem);
  const { controllable }: IHumanPathControlled = path;
  const none: number[] = controllable.map((): number => 0);
  if (!path.success)
    return { status: "controllable", parametrization: none, controllable };
  const fastest: number[] | undefined = traverseHumanPath(
    path,
    problem.start,
    false,
  );
  return fastest === undefined
    ? { status: "forward", parametrization: none, controllable }
    : { status: "ok", parametrization: fastest, controllable };
}

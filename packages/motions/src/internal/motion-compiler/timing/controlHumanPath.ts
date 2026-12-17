import type { IHumanSeidelFeasible2 } from "../../sequential-convex/IHumanSeidelFeasible2";
import type { IHumanSeidelInfeasible } from "../../sequential-convex/IHumanSeidelInfeasible";
import { HUMAN_PATH_PARAMETERIZATION_INITIAL_X } from "./HUMAN_PATH_PARAMETERIZATION_INITIAL_X";
import type { IHumanPathControlled } from "./IHumanPathControlled";
import type { IHumanPathParameterizationProblem } from "./IHumanPathParameterizationProblem";
import type { IHumanPathParameterizationStage } from "./IHumanPathParameterizationStage";
import { prepareSolveHumanPathStage } from "./prepareSolveHumanPathStage";
import { solveHumanPathStages } from "./solveHumanPathStages";

/**
 * The controllable sets of a path, TOPP-RA's backward pass: at each gridpoint
 * the squared path speeds from which the end's speed can still be reached.
 *
 * Port of `computeControllableSets` (cpp/src/toppra/algorithm.cpp) of
 * github.com/hungpham2511/toppra at 8a2a9252e42089f1082d8d5d69b9852f32d0b338,
 * MIT, Copyright (c) 2017 Hung Pham. The upper problem (`g_upper`) maximizes
 * the squared speed and the lower (`g_lower`) minimizes it.
 *
 * @throws When a velocity constraint bounds a quantity that does not move away
 *   from zero, or the gridpoints do not increase.
 */
export function controlHumanPath(
  problem: IHumanPathParameterizationProblem,
): IHumanPathControlled {
  const stages: readonly IHumanPathParameterizationStage[] =
    solveHumanPathStages(problem);
  const n: number = problem.path.gridpoints.length - 1;
  const solve: ReturnType<typeof prepareSolveHumanPathStage>[] = stages
    .slice(0, n)
    .map(prepareSolveHumanPathStage);
  const controllable: [number, number][] = problem.path.gridpoints.map(
    (): [number, number] => [0, 0],
  );
  const fastControls: number[] = new Array<number>(n).fill(0);
  const slowControls: number[] = new Array<number>(n).fill(0);
  const controlled: IHumanPathControlled = {
    success: false,
    stages,
    solve,
    controllable,
    fastControls,
    slowControls,
  };
  controllable[n] = [problem.end * problem.end, problem.end * problem.end];
  for (let i: number = n - 1; i >= 0; --i) {
    const next: [number, number] = controllable[i + 1]!;
    const up: IHumanSeidelFeasible2 | IHumanSeidelInfeasible = solve[i]!(
      [1e-9, -1],
      HUMAN_PATH_PARAMETERIZATION_INITIAL_X,
      next,
    );
    if (!up.feasible) return controlled;
    controllable[i]![1] = up.optvar[1];
    fastControls[i] = up.optvar[0];
    const down: IHumanSeidelFeasible2 | IHumanSeidelInfeasible = solve[i]!(
      [-1e-9, 1],
      HUMAN_PATH_PARAMETERIZATION_INITIAL_X,
      next,
    );
    if (!down.feasible) return controlled;
    controllable[i]![0] = Math.max(0, down.optvar[1]);
    slowControls[i] = down.optvar[0];
  }
  return { ...controlled, success: true };
}

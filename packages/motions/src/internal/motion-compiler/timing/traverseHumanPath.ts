import type { IHumanSeidelFeasible2 } from "../../sequential-convex/IHumanSeidelFeasible2";
import type { IHumanSeidelInfeasible } from "../../sequential-convex/IHumanSeidelInfeasible";
import type { IHumanPathControlled } from "./IHumanPathControlled";

/**
 * The fastest or the slowest traversal of a path within its controllable sets,
 * as the squared path speed at each gridpoint, or undefined when the start's
 * speed cannot reach the end.
 *
 * Port of `TOPPRA::computeForwardPass` (cpp/src/toppra/algorithm/toppra.cpp)
 * and, for the slowest, of `TOPPRAsd._forward_step` with `slow=True`
 * (python/toppra/algorithm/reachabilitybased/desired_duration_algorithm.py) of
 * github.com/hungpham2511/toppra at 8a2a9252e42089f1082d8d5d69b9852f32d0b338,
 * MIT, Copyright (c) 2017 Hung Pham. At an end of a controllable set the stage
 * is a vertex that admits one control, which the backward pass found.
 */
export function traverseHumanPath(
  path: IHumanPathControlled,
  start: number,
  slow: boolean,
): number[] | undefined {
  const { stages, solve, controllable }: IHumanPathControlled = path;
  const n: number = solve.length;
  const traversal: number[] = new Array<number>(n + 1).fill(0);
  traversal[0] = start * start;
  const sign: number = slow ? 1 : -1;
  for (let i: number = 0; i < n; ++i) {
    const twice: number = 2 * stages[i]!.delta!;
    const x: number = traversal[i]!;
    const [lower, upper]: [number, number] = controllable[i + 1]!;
    const solved: IHumanSeidelFeasible2 | IHumanSeidelInfeasible = solve[i]!(
      [sign * twice, sign],
      [x, x],
      controllable[i + 1]!,
    );
    let u: number;
    if (solved.feasible) u = solved.optvar[0];
    else if (x === controllable[i]![1]) u = path.fastControls[i]!;
    else if (x === controllable[i]![0]) u = path.slowControls[i]!;
    else return undefined;
    const step: number = twice * u;
    const rounding: number =
      4 * Number.EPSILON * (Math.abs(x) + Math.abs(step));
    let end: number = x + step;
    if (slow ? end - lower <= rounding : upper - end <= rounding)
      end = slow ? lower : upper;
    traversal[i + 1] = Math.min(upper, Math.max(lower, end));
  }
  return traversal;
}

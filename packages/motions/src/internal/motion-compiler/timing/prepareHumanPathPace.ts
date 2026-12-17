import type { IHumanPathControlled } from "./IHumanPathControlled";
import type { IHumanPathPace } from "./IHumanPathPace";
import type { IHumanPathParameterizationProblem } from "./IHumanPathParameterizationProblem";
import type { IHumanPathParameterizationTimed } from "./IHumanPathParameterizationTimed";
import { controlHumanPath } from "./controlHumanPath";
import { timeHumanPath } from "./timeHumanPath";
import { traverseHumanPath } from "./traverseHumanPath";

/**
 * The paces of a fixed path between its end speeds, or undefined when none
 * exists. The path itself never changes.
 *
 * Port of `TOPPRAsd.compute_parameterization`
 * (python/toppra/algorithm/reachabilitybased/desired_duration_algorithm.py) of
 * github.com/hungpham2511/toppra at 8a2a9252e42089f1082d8d5d69b9852f32d0b338,
 * MIT, Copyright (c) 2017 Hung Pham: the fastest and the slowest traversal mix
 * by one factor, and a bisection finds the factor of the requested length. A
 * mix of two feasible traversals is feasible (Johnson and Hauser 2012,
 * "Optimal acceleration-bounded trajectory planning in dynamic environments
 * along a specified path", Lemma 1).
 *
 * The original returns its nearest traversal for a length out of reach. Here
 * that length has no pace.
 */
export function prepareHumanPathPace(
  problem: IHumanPathParameterizationProblem,
): IHumanPathPace | undefined {
  const path: IHumanPathControlled = controlHumanPath(problem);
  if (!path.success) return undefined;
  const fast: number[] | undefined = traverseHumanPath(
    path,
    problem.start,
    false,
  );
  const slow: number[] | undefined = traverseHumanPath(
    path,
    problem.start,
    true,
  );
  if (fast === undefined || slow === undefined) return undefined;
  const { gridpoints } = problem.path;
  const fastest: IHumanPathParameterizationTimed | undefined = timeHumanPath(
    gridpoints,
    fast,
  );
  if (fastest === undefined) return undefined;
  const slowest: IHumanPathParameterizationTimed | undefined = timeHumanPath(
    gridpoints,
    slow,
  );
  const least: number = fastest.times.at(-1)!;
  const greatest: number | null = slowest?.times.at(-1) ?? null;
  return {
    least,
    greatest,
    time: (
      seconds: number,
      tolerance: number,
    ): IHumanPathParameterizationTimed | undefined => {
      if (Math.abs(seconds - least) <= tolerance) return fastest;
      if (greatest !== null && Math.abs(seconds - greatest) <= tolerance)
        return slowest;
      if (!(seconds > least && seconds < (greatest ?? Infinity)))
        return undefined;
      let low: number = 1;
      let high: number = 0;
      while (true) {
        const alpha: number = 0.5 * (low + high);
        if (alpha === low || alpha === high) return undefined;
        const timed: IHumanPathParameterizationTimed | undefined =
          timeHumanPath(
            gridpoints,
            fast.map(
              (x: number, i: number): number =>
                alpha * x + (1 - alpha) * slow[i]!,
            ),
          );
        const length: number = timed?.times.at(-1) ?? Infinity;
        if (Math.abs(length - seconds) <= tolerance) return timed;
        if (length < seconds) low = alpha;
        else high = alpha;
      }
    },
  };
}

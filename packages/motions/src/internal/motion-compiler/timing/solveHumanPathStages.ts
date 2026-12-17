import { preparePresolveHumanSeidel } from "../../sequential-convex/preparePresolveHumanSeidel";
import { HUMAN_PATH_PARAMETERIZATION_MAX_SD } from "./HUMAN_PATH_PARAMETERIZATION_MAX_SD";
import type { IHumanPathParameterizationPath } from "./IHumanPathParameterizationPath";
import type { IHumanPathParameterizationProblem } from "./IHumanPathParameterizationProblem";
import type { IHumanPathParameterizationStage } from "./IHumanPathParameterizationStage";

/*
 * Every TOPP-RA stage's rows and bounds (`Seidel::initialize`,
 * cpp/src/toppra/solver/seidel.cpp; `LinearJointVelocity` and
 * `LinearJointAcceleration`, cpp/src/toppra/constraint/, under the
 * `Interpolation` discretisation, `collocationToInterpolate`,
 * cpp/src/toppra/constraint.cpp; github.com/hungpham2511/toppra at commit
 * 8a2a9252e42089f1082d8d5d69b9852f32d0b338, MIT, Copyright (c) 2017 Hung
 * Pham): each acceleration constraint's rows, each velocity constraint's bound
 * on x, then the presolve of every stage from its third row.
 * Parameter problem: The path and its constraints.
 * Returns: The stages.
 * When the gridpoints do not increase (`Invalid times.`), or a velocity
 * constraint bounds a quantity that does not move away from zero
 * (`BoxConstraint is infeasible`).
 */
export function solveHumanPathStages(
  problem: IHumanPathParameterizationProblem,
): IHumanPathParameterizationStage[] {
  const path: IHumanPathParameterizationPath = problem.path;
  const s: readonly number[] = path.gridpoints;
  const n: number = s.length - 1;
  const deltas: number[] = s
    .slice(1)
    .map((v: number, i: number): number => v - s[i]!);
  if (deltas.some((d: number): boolean => d <= 0))
    throw new Error("Invalid times.");
  const rows: [number, number, number][][] = s.map(
    (): [number, number, number][] => [
      [0, 0, -1],
      [0, 0, -1],
    ],
  );
  const low: [number, number][] = s.map((): [number, number] => [
    -Infinity,
    -Infinity,
  ]);
  const high: [number, number][] = s.map((): [number, number] => [
    Infinity,
    Infinity,
  ]);

  // LinearJointAcceleration, collocated at s_i and interpolated to s_{i+1}
  // through x_{i+1} = x_i + 2 delta_i u_i.
  for (const limit of problem.accelerations)
    for (let i: number = 0; i <= n; ++i) {
      const a: readonly number[] = path.first[i]!;
      const b: readonly number[] = path.second[i]!;
      const tailA: number[] =
        i < n
          ? path.first[i + 1]!.map(
              (v: number, k: number): number =>
                v + 2 * deltas[i]! * path.second[i + 1]![k]!,
            )
          : [...path.first[n]!];
      const tailB: readonly number[] = path.second[Math.min(i + 1, n)]!;
      const sides: readonly (readonly [
        readonly number[],
        readonly number[],
      ])[] = [
        [a, b],
        [tailA, tailB],
      ];
      for (const [ai, bi] of sides) {
        ai.forEach((v: number, k: number): void => {
          const upper: number = limit.upper[k]!;
          const lower: number = limit.lower[k]!;
          if (upper < Infinity) rows[i]!.push([v, bi[k]!, -upper]);
          if (lower > -Infinity) rows[i]!.push([-v, -bi[k]!, lower]);
        });
      }
    }

  // LinearJointVelocity: a bound on x at each gridpoint.
  for (const limit of problem.velocities)
    for (let i: number = 0; i <= n; ++i) {
      const [sdmin, sdmax] = limit.first[i]!.reduce(
        (
          [min, max]: readonly [number, number],
          v: number,
          k: number,
        ): readonly [number, number] => {
          const lower: number = limit.lower[i]![k]!;
          const upper: number = limit.upper[i]![k]!;
          const inverse: number = 1 / v;
          if (v > 0)
            return [
              Math.max(lower * inverse, min),
              Math.min(upper * inverse, max),
            ];
          if (v < 0)
            return [
              Math.max(upper * inverse, min),
              Math.min(lower * inverse, max),
            ];
          if (upper < 0 || lower > 0)
            throw new Error("BoxConstraint is infeasible");
          return [min, max];
        },
        [
          -HUMAN_PATH_PARAMETERIZATION_MAX_SD,
          HUMAN_PATH_PARAMETERIZATION_MAX_SD,
        ],
      );
      low[i]![1] = Math.max(low[i]![1], sdmin > 0 ? sdmin * sdmin : 0);
      high[i]![1] = Math.min(high[i]![1], sdmax * sdmax);
    }

  // Rows 0 and 1, the next stage's bounds, change with each solve.
  const presolve: ReturnType<typeof preparePresolveHumanSeidel> = preparePresolveHumanSeidel(
    2,
  );
  return rows.map((row, i): IHumanPathParameterizationStage => {
    const stage: ReturnType<typeof presolve> = presolve(row, low[i]!, high[i]!);
    return {
      delta: deltas[i],
      rows: stage.rows,
      low: stage.low,
      high: stage.high,
    };
  });
}

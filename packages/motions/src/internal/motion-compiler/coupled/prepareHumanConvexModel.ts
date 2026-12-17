import { AutoMovieCoreSparseQuadratic } from "@automovie/core";
import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import type { IHumanSequentialConvexObjective } from "./IHumanSequentialConvexObjective";
import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";

/**
 * Build the convex model about one iterate.
 *
 * Each constraint row becomes a penalty as sco's `cntsToCosts` makes it
 * (tesseract-robotics/trajopt 23335de0, `trajopt_sco/src/optimizers.cpp`): an
 * equality adds two nonnegative variables (`ConvexObjective::addAbs`), an
 * inequality one (`addHinge`, both `modeling.cpp`). A higher merit coefficient
 * changes only the linear cost and a smaller box only the bounds, so the sparse
 * solver keeps its factorization across both.
 *
 * @param props The iterate, its bounds, the convexified costs and the
 *   linearised constraints.
 * @returns The model at the merit coefficient of each constraint.
 */
export function prepareHumanConvexModel(
  props: IProps,
): (
  coefficients: readonly number[],
) => IAutoMovieMotionHumanSequentialConvex.IModel<readonly number[]> {
  const { x, low, high, costs, constraints }: IProps = props;
  const n: number = x.length;
  const linear: number[] = new Array<number>(n).fill(0);
  const curvature: Map<number, number>[] = x.map(
    (): Map<number, number> => new Map(),
  );
  let objective: number = 0;
  for (const cost of costs) {
    objective += cost.value;
    cost.index.forEach((i: number, a: number): void => {
      linear[i]! += cost.gradient[a]!;
      cost.index.forEach((j: number, b: number): void => {
        const h: number = cost.curvature[a]![b]!;
        if (i <= j && h !== 0)
          curvature[j]!.set(i, (curvature[j]!.get(i) ?? 0) + h);
      });
    });
  }

  // Constraint rows, then the variables' own bounds.
  const columns: Map<number, number>[] = x.map(
    (): Map<number, number> => new Map(),
  );
  const lower: number[] = [];
  const upper: number[] = [];
  const owners: number[] = [];
  function slack(owner: number, row: number, coefficient: number): void {
    owners.push(owner);
    columns.push(new Map([[row, coefficient]]));
  }
  constraints.forEach(({ equality, rows }: ILinearised, owner: number): void => {
    for (const { value, index, slope } of rows) {
      const row: number = lower.length;
      index.forEach((i: number, a: number): void => {
        if (slope[a] !== 0) columns[i]!.set(row, slope[a]!);
      });
      slack(owner, row, -1);
      if (equality) slack(owner, row, 1);
      lower.push(equality ? -value : -Infinity);
      upper.push(-value);
    }
  });
  const bounds: number = lower.length;
  columns.forEach((column: Map<number, number>, i: number): void => {
    column.set(bounds + i, 1);
    lower.push(i < n ? -Infinity : 0);
    upper.push(Infinity);
  });
  const hessian: AutoMovieCoreSparseQuadratic.IMatrix = compress(
    columns.length,
    columns.map((_: Map<number, number>, i: number): Map<number, number> =>
      curvature[i] ?? new Map<number, number>(),
    ),
  );
  const matrix: AutoMovieCoreSparseQuadratic.IMatrix = compress(
    lower.length,
    columns,
  );
  const program: AutoMovieCoreSparseQuadratic.IPrepared =
    AutoMovieCoreSparseQuadratic.prepare({ hessian, constraints: matrix });

  return (
    coefficients: readonly number[],
  ): IAutoMovieMotionHumanSequentialConvex.IModel<readonly number[]> => {
    const priced: number[] = [
      ...linear,
      ...owners.map((owner: number): number => coefficients[owner]!),
    ];
    return {
      solve: (
        box: number,
      ): IAutoMovieMotionHumanSequentialConvex.IStep<readonly number[]> => {
        // `setTrustBoxConstraints` centres the box on the iterate clamped
        // into its bounds, so the box is never empty.
        for (let i: number = 0; i < n; ++i) {
          const centre: number = Math.min(Math.max(x[i]!, low[i]!), high[i]!);
          lower[bounds + i] = Math.max(centre - box, low[i]!) - x[i]!;
          upper[bounds + i] = Math.min(centre + box, high[i]!) - x[i]!;
        }
        const solved: AutoMovieCoreSparseQuadratic.IResult = program.solve({
          hessian,
          constraints: matrix,
          linear: priced,
          lower,
          upper,
        });
        if (!solved.success) return { trial: x, merit: Infinity, failed: true };
        const step: readonly number[] = solved.value.x.slice(0, n);
        return {
          trial: x.map((v: number, i: number): number => v + step[i]!),
          merit:
            objective +
            readQuadratic(linear, curvature, step) +
            constraints.reduce(
              (sum: number, constraint: ILinearised, owner: number): number =>
                sum + coefficients[owner]! * readViolation(constraint, step),
              0,
            ),
          failed: false,
        };
      },
    };
  };
}

/** `ConvexConstraints::violation` of the linearised rows after a step. */
function readViolation(
  { equality, rows }: ILinearised,
  step: readonly number[],
): number {
  let sum: number = 0;
  for (const { value, index, slope } of rows) {
    let moved: number = value;
    for (let a: number = 0; a < index.length; ++a)
      moved += slope[a]! * step[index[a]!]!;
    sum += equality ? Math.abs(moved) : Math.max(0, moved);
  }
  return sum;
}

function readQuadratic(
  linear: readonly number[],
  curvature: readonly ReadonlyMap<number, number>[],
  step: readonly number[],
): number {
  let sum: number = 0;
  step.forEach((d: number, j: number): void => {
    sum += linear[j]! * d;
    for (const [i, h] of curvature[j]!)
      sum += (i === j ? h / 2 : h) * step[i]! * d;
  });
  return sum;
}

/** Compress columns of row-to-value entries, the rows ascending. */
function compress(
  rows: number,
  columns: readonly ReadonlyMap<number, number>[],
): AutoMovieCoreSparseQuadratic.IMatrix {
  const start: number[] = [0];
  const index: number[] = [];
  const value: number[] = [];
  for (const column of columns) {
    for (const [row, entry] of [...column].sort(
      ([a]: [number, number], [b]: [number, number]): number => a - b,
    )) {
      index.push(row);
      value.push(entry);
    }
    start.push(index.length);
  }
  return { rows, columns: columns.length, start, index, value };
}

interface ILinearised {
  equality: boolean;
  rows: readonly IHumanSequentialConvexRow[];
}

interface IProps {
  x: readonly number[];
  low: readonly number[];
  high: readonly number[];
  costs: readonly IHumanSequentialConvexObjective[];
  constraints: readonly ILinearised[];
}

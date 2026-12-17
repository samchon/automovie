import type {
  IAutoMovieArchetypeError,
  IAutoMovieGarmentDeclaration,
  IAutoMovieVector2,
} from "@automovie/interface";

import { prepareDenseCholesky } from "../dense-linear-algebra/prepareDenseCholesky";
import { createGarmentError } from "./createGarmentError";
import { findGarmentRun } from "./findGarmentRun";
import { readGarmentCoordinate } from "./readGarmentCoordinate";
import { sampleGarmentRun } from "./sampleGarmentRun";

/** One length that must vanish, as straight pieces with their signs. */
interface IGarmentEquation {
  axis: string;
  /** The stated length that the pieces add up to. */
  equals: number;
  runs: {
    run: IAutoMovieGarmentDeclaration.IRun;
    end: IAutoMovieGarmentDeclaration.IPoint;
    sign: 1 | -1;
  }[];
}

/**
 * Solve the unknown coordinates, so that each stated run has its length and each
 * reflected run meets both its ends.
 *
 * SolveSpace `src/system.cpp`, `System::NewtonSolve` (method only): solve the
 * linearized equations and halve the step until the squared residual falls, at
 * most 8 times, for at most 50 steps. With as many equations as unknowns or
 * more, the step comes from the normal equations, as Ceres 70d6efc7c7
 * `internal/ceres/dense_normal_cholesky_solver.cc` takes it. Here the steps end
 * when no halving lowers the residual, which must then be rounding.
 *
 * Each unknown starts midway in its range. Its solution must lie inside.
 */
export function solveGarmentUnknowns(
  declaration: IAutoMovieGarmentDeclaration,
  errors: IAutoMovieArchetypeError[],
): Record<string, number> {
  const unknowns: readonly IAutoMovieGarmentDeclaration.IUnknown[] =
    declaration.unknowns ?? [];
  const equations: IGarmentEquation[] = listEquations(declaration);
  const record = (values: readonly number[]): Record<string, number> =>
    Object.fromEntries(unknowns.map(({ id }, i) => [id, values[i]!]));
  const slopes = unknowns.map((_, i) => {
    // A coordinate's derivative is its share of the unknown.
    const unit = record(unknowns.map((__, j) => (i === j ? 1 : 0)));
    const read = readGarmentCoordinate(unit);
    return (coordinate: IAutoMovieGarmentDeclaration.Coordinate): number =>
      typeof coordinate === "number" ? 0 : read({ at: 0, plus: coordinate.plus });
  });
  let values: number[] = unknowns.map(({ below }) => below / 2);
  let residual: number[] = measure(values).residual;
  if (unknowns.length)
    for (let step: number = 0; step < 50; ++step) {
      const { rows } = measure(values, true);
      const solve = prepareDenseCholesky(
        unknowns.map((_, i) => unknowns.map((__, j) =>
          rows.reduce((sum, row) => sum + row[i]! * row[j]!, 0))),
      );
      if (!solve) break;
      const move: number[] = solve(
        unknowns.map((_, i) =>
          rows.reduce((sum, row, e) => sum - row[i]! * residual[e]!, 0)),
      );
      let next: number[] | null = null;
      for (let tries: number = 0; tries < 8 && !next; ++tries) {
        const trial: number[] = values.map((x, i) => x + move[i]! / 2 ** tries);
        const left: number[] = measure(trial).residual;
        if (square(left) < square(residual)) {
          next = trial;
          residual = left;
        }
      }
      if (!next) break;
      values = next;
    }
  const { sizes } = measure(values);
  for (const [i, equation] of equations.entries())
    // Only absorb the rounding of the added pieces.
    if (!(Math.abs(residual[i]!) <= 8 * Number.EPSILON * sizes[i]!))
      errors.push(
        createGarmentError(declaration, equation.axis, residual[i],
          `"${equation.axis}" misses its length by ${residual[i]} m`),
      );
  if (equations.length < unknowns.length)
    errors.push(
      createGarmentError(declaration, "unknowns", unknowns.map(({ id }) => id),
        "each unknown needs an equation of its own"),
    );
  // Where a length is out of reach, the unknowns stopped anywhere.
  for (const [i, { id, below }] of unknowns.entries())
    if (!errors.length && !(values[i]! > 0 && values[i]! < below))
      errors.push(
        createGarmentError(declaration, id, values[i],
          `the solution ${values[i]} of "${id}" leaves its range`, undefined,
          { kind: "range", minimum: 0, maximum: below, unit: "m", open: "both" }),
      );
  return record(values);

  function measure(at: readonly number[], slope: boolean = false): {
    residual: number[];
    /** Derivatives of each equation by each unknown. */
    rows: number[][];
    /** Each equation's length times its count of pieces. */
    sizes: number[];
  } {
    const read = readGarmentCoordinate(record(at));
    const rows: number[][] = [];
    const sizes: number[] = [];
    const left: number[] = equations.map(({ equals, runs }) => {
      let sum: number = -equals;
      let size: number = equals;
      let pieces: number = 0;
      const row: number[] = unknowns.map(() => 0);
      for (const { run, end, sign } of runs) {
        const points: IAutoMovieVector2[] = sampleGarmentRun(run, end, read);
        const changes: IAutoMovieVector2[][] = slope
          ? slopes.map((one) => sampleGarmentRun(run, end, one))
          : [];
        for (let k: number = 1; k < points.length; ++k) {
          const x: number = points[k]!.x - points[k - 1]!.x;
          const y: number = points[k]!.y - points[k - 1]!.y;
          const length: number = Math.hypot(x, y);
          sum += sign * length;
          size += length;
          ++pieces;
          for (const [i, change] of changes.entries())
            row[i]! += sign * (
              x * (change[k]!.x - change[k - 1]!.x) +
              y * (change[k]!.y - change[k - 1]!.y)
            ) / length;
        }
      }
      rows.push(row);
      sizes.push(size * pieces);
      return sum;
    });
    return { residual: left, rows, sizes };
  }
}

function square(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value * value, 0);
}

function listEquations(
  declaration: IAutoMovieGarmentDeclaration,
): IGarmentEquation[] {
  const find = (piece: string, run: string) =>
    findGarmentRun(declaration, piece, run)!;
  const chord = (run: ReturnType<typeof find>, sign: 1 | -1) => ({
    run: { id: run.run.id, from: run.run.from, allowance: 0 },
    end: run.end,
    sign,
  });
  return [
    ...(declaration.lengths ?? []).map(({ piece, runs, equals }) => ({
      axis: `lengths[${piece}]`,
      equals,
      runs: runs.map((run) => ({ ...find(piece, run), sign: 1 as const })),
    })),
    ...declaration.pieces.flatMap((piece) =>
      piece.runs.flatMap(({ id, like }) =>
        like
          ? [{
              axis: `pieces[${piece.id}].runs[${id}].like`,
              equals: 0,
              runs: [
                chord(find(piece.id, id), 1),
                chord(find(like.piece, like.run), -1),
              ],
            }]
          : [],
      ),
    ),
  ];
}

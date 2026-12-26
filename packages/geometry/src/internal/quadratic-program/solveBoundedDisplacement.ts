import type {
  IAutoMovieGeometryError,
  IAutoMovieQuadraticRow,
  IAutoMovieResult,
  IAutoMovieSolveBoundedDisplacement,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IBoundedDisplacementRowError } from "./boundedDisplacement/IBoundedDisplacementRowError";
import { admitQuadraticProgram } from "./quadraticProgram";
import { solveRestrictedDisplacement } from "./solveRestrictedDisplacement";

/**
 * Minimize mass-weighted squared travel within bounds and rows.
 *
 * The objective is `1/2 sum(mass[i] travel[i]^2)` with `0 <= travel <= upper`.
 * Each round adds every group's worst unsatisfied row; row order breaks ties.
 * An already-clear problem needs no solve. Tolerance is an absolute row error
 * in the caller's units, and `maximumRounds` a positive budget.
 *
 * Rows that contradict the caps or each other are met as nearly as they can be,
 * by the least sum of their squared shortfalls. The travel with the smallest
 * violation of all rounds is then the value beside the error.
 */
export function solveBoundedDisplacement(
  input: IAutoMovieSolveBoundedDisplacement.IInput,
): IAutoMovieResult<
  IAutoMovieSolveBoundedDisplacement.IResult,
  IAutoMovieGeometryError,
  IAutoMovieSolveBoundedDisplacement.IResult | null
> {
  if (
    !Number.isFinite(input.tolerance) ||
    input.tolerance <= 0 ||
    !Number.isSafeInteger(input.maximumRounds) ||
    input.maximumRounds <= 0
  )
    return refuseGeometry(
      "construction",
      "Displacement needs positive tolerance and integer round budget.",
      { value: { tolerance: input.tolerance, maximumRounds: input.maximumRounds } },
    );
  if (
    input.upper.length !== input.mass.length ||
    input.mass.some((value: number): boolean => !Number.isFinite(value) || value <= 0)
  )
    return refuseGeometry(
      "construction",
      "Displacement needs positive masses and matching upper bounds.",
      { path: "$input.mass", value: { mass: input.mass.length, upper: input.upper.length } },
    );
  // Use the same admission as the full QP, including currently clear rows.
  try {
    admitQuadraticProgram({
      diagonal: input.mass,
      linear: input.mass.map((): number => 0),
      rows: [
        ...input.constraints.map(
          (
            { row }: IAutoMovieSolveBoundedDisplacement.IInputConstraint,
          ): IAutoMovieQuadraticRow => row,
        ),
        ...input.upper.map(
          (upper: number, i: number): IAutoMovieQuadraticRow => ({
            indices: [i],
            weights: [1],
            lower: 0,
            upper,
          }),
        ),
      ],
      initial: input.upper,
    });
  } catch (error) {
    return refuseGeometry("construction", (error as Error).message);
  }
  const selected: IAutoMovieQuadraticRow[] = [];
  const taken: boolean[] = input.constraints.map((): boolean => false);
  let travel: number[] = input.mass.map((): number => 0);
  let status: number | null = null;
  let elastic: boolean = false;
  let best = null as IAutoMovieSolveBoundedDisplacement.IResult | null;
  for (let rounds: number = 0;; rounds++) {
    let violation: number = 0;
    // Each group's worst row, by the group, and the groups in the order found.
    const worst: (IBoundedDisplacementRowError | undefined)[] = [];
    const groups: number[] = [];
    for (let i: number = 0; i < input.constraints.length; i++) {
      const { row, group }: IAutoMovieSolveBoundedDisplacement.IInputConstraint =
        input.constraints[i]!;
      const value: number = row.indices.reduce(
        (sum: number, id: number, j: number): number =>
          sum + row.weights[j]! * travel[id]!,
        0,
      );
      const error: number = Math.max(
        0,
        row.lower === null ? 0 : row.lower - value,
        row.upper === null ? 0 : value - row.upper,
      );
      violation = Math.max(violation, error);
      if (taken[i]! || error <= input.tolerance) continue;
      const previous: IBoundedDisplacementRowError | undefined =
        worst[group];
      if (previous === undefined) groups.push(group);
      if (previous === undefined || error > previous.error)
        worst[group] = { index: i, error };
    }
    if (best === null || violation < best.violation)
      best = { travel, violation, rounds, status };
    if (violation <= input.tolerance)
      return { success: true, value: { travel, violation, rounds, status } };
    if (rounds === input.maximumRounds || groups.length === 0)
      return missed(best, rounds === input.maximumRounds ? "within the round budget" : "together");
    for (const group of groups) {
      const { index }: IBoundedDisplacementRowError = worst[group]!;
      taken[index] = true;
      const { row }: IAutoMovieSolveBoundedDisplacement.IInputConstraint = input.constraints[index]!;
      // No travel changes a row without a weight. It counts in the violation.
      if (row.weights.some((weight: number): boolean => weight !== 0))
        selected.push(row);
    }
    if (selected.length === 0) continue;
    let solved: ReturnType<typeof solveRestrictedDisplacement> =
      solveRestrictedDisplacement(input, selected, elastic);
    if (solved.travel === null && !elastic) {
      elastic = true;
      solved = solveRestrictedDisplacement(input, selected, elastic);
    }
    status = solved.status;
    if (solved.travel === null)
      return missed(best, `by the solver, which stopped with status ${status},`);
    // All original rows are read again on these exact values in the next round.
    travel = solved.travel;
  }
}

/** The best travel found, beside what it misses. */
function missed(
  value: IAutoMovieSolveBoundedDisplacement.IResult,
  how: string,
): IAutoMovieResult.IFailure<IAutoMovieSolveBoundedDisplacement.IResult, IAutoMovieGeometryError> {
  return {
    ...refuseGeometry(
      "construction",
      `The rows of a bounded displacement cannot all be met ${how} inside its caps; the best travel misses one by ${value.violation}.`,
      {
        path: "$input.constraints",
        value: value.violation,
        expected: "Rows that some travel between zero and the caps meets within the tolerance.",
        fix: "Raise the caps or the round budget, or relax the rows.",
      },
    ),
    value,
  };
}

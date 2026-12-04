import {
  type IAutoMovieQuadraticRow,
  type IAutoMovieSolveBoundedDisplacement,
} from "@automovie/interface";
import {
  admitQuadraticProgram,
  solveQuadraticProgram,
} from "./quadraticProgram";

interface ISolveBoundedDisplacementBound {
  indices: number[];
  weights: number[];
  lower: number;
  upper: number;
}

interface ISolveBoundedDisplacementProblem {
  diagonal: readonly number[];
  linear: number[];
  rows: IAutoMovieQuadraticRow[];
  initial: readonly number[];
}

interface ISolveBoundedDisplacementWorstEntry {
  index: number;
  error: number;
}

interface ISolveBoundedDisplacementPrevious {
  index: number;
  error: number;
}

interface ISolveBoundedDisplacementColumn {
  id: number;
  weight: number;
}

/**
 * Minimize 1/2 sum(mass[i] * travel[i]^2) with 0 <= travel <= upper and every
 * supplied row. Masses are strictly positive. Each row has a grouping
 * identity used to add its group's worst unsatisfied condition per round. Row
 * order breaks equal-error ties deterministically. The all-zero start is the
 * exact unconstrained minimum, so an already-clear problem needs no native
 * solve.
 *
 * Inputs must be scaled by the caller into suitable numerical units.
 * Tolerance is a positive absolute row-value error in those units, not
 * anatomical slack. Maximum rounds is a positive integer work budget. An
 * unsatisfied restricted problem with no participating variable refuses
 * before numerical iteration. Native failure, an exhausted budget or a
 * residual that fails on already selected rows throws with native status,
 * residual and round count. This owner admits displacement before any
 * geometry consumer can apply it; no relaxed bound or objective is
 * substituted.
 */
export function solveBoundedDisplacement(
  input: IAutoMovieSolveBoundedDisplacement.IInput,
): IAutoMovieSolveBoundedDisplacement.IResult {
  if (input.tolerance <= 0 || input.maximumRounds <= 0)
    throw new Error(
      "Displacement needs positive tolerance and integer round budget.",
    );
  if (
    input.upper.length !== input.mass.length ||
    input.mass.some((value: number): boolean => value <= 0)
  )
    throw new Error(
      "Displacement needs positive masses and matching upper bounds.",
    );
  const bounds: ISolveBoundedDisplacementBound[] = Array.from(
    input.upper,
    (
      upper: number,
      i: number,
    ): {
      indices: number[];
      weights: number[];
      lower: number;
      upper: number;
    } => ({
      indices: [i],
      weights: [1],
      lower: 0,
      upper,
    }),
  );
  const problem: ISolveBoundedDisplacementProblem = {
    diagonal: input.mass,
    linear: input.mass.map((): number => 0),
    rows: [
      ...input.constraints.map(
        ({
          row,
        }: {
          row: IAutoMovieQuadraticRow;
          group: number;
        }): IAutoMovieQuadraticRow => row,
      ),
      ...bounds,
    ],
    initial: input.upper,
  };
  // Use the same admission as the full QP, including currently clear rows.
  admitQuadraticProgram(problem);
  const selected: number[] = [];
  const taken: boolean[] = input.constraints.map((): boolean => false);
  let travel: number[] = input.mass.map((): number => 0),
    status: number | null = null;
  for (let rounds: number = 0; ; rounds++) {
    let violation: number = 0;
    // Each group's worst row, by the group, and the groups in the order found.
    const worst: (ISolveBoundedDisplacementWorstEntry | undefined)[] = [];
    const groups: number[] = [];
    for (let i: number = 0; i < input.constraints.length; i++) {
      const { row, group }: { row: IAutoMovieQuadraticRow; group: number } =
        input.constraints[i];
      const value: number = row.indices.reduce(
        (sum: number, id: number, j: number): number =>
          sum + row.weights[j] * travel[id],
        0,
      );
      const error: number = Math.max(
        0,
        row.lower === null ? 0 : row.lower - value,
        row.upper === null ? 0 : value - row.upper,
      );
      violation = Math.max(violation, error);
      if (taken[i]! || error <= input.tolerance) continue;
      const previous: ISolveBoundedDisplacementPrevious | undefined =
        worst[group];
      if (previous === undefined) groups.push(group);
      if (previous === undefined || error > previous.error)
        worst[group] = { index: i, error };
    }
    if (violation <= input.tolerance)
      return { travel, violation, rounds, status };
    if (rounds === input.maximumRounds || groups.length === 0)
      throw new Error(
        `Bounded displacement did not converge: status ${status}, residual ${violation}, rounds ${rounds}.`,
      );
    for (const group of groups) {
      selected.push(worst[group]!.index);
      taken[worst[group]!.index] = true;
    }
    const rows: IAutoMovieQuadraticRow[] = selected.map(
      (i: number): IAutoMovieQuadraticRow => input.constraints[i].row,
    );
    // This restricted objective is diagonal with positive mass and zero linear
    // cost. A variable absent from every selected affine row has the exact
    // minimizer zero inside its [0, cap] interval. Eliminate that independent
    // block before numerical iteration: an interior-point barrier otherwise
    // leaves sqrt(energy error) travel near its zero optimum. Exact zero weights
    // do not couple variables; every nonzero weight, however small, does.
    const incident: boolean[] = input.mass.map((): boolean => false);
    for (const row of rows)
      for (let j: number = 0; j < row.indices.length; j++)
        if (row.weights[j] !== 0) incident[row.indices[j]] = true;
    const variables: number[] = input.mass
      .map((_: number, i: number): number => i)
      .filter((i: number): boolean => incident[i]);
    if (variables.length === 0)
      throw new Error("Bounded displacement has inconsistent constant rows.");
    const places: number[] = [];
    for (const [place, id] of variables.entries()) places[id] = place;
    const solved: {
      status: number;
      iterations: number;
      primalResidual: number;
      dualResidual: number;
      objective: number;
      dualObjective: number;
      primal: number[];
      dual: number[];
    } & { maximumViolation: number; stationarityResidual: number } =
      solveQuadraticProgram({
        diagonal: variables.map((id: number): number => input.mass[id]),
        linear: variables.map((): number => 0),
        rows: rows
          .map(
            (
              row: IAutoMovieQuadraticRow,
            ): {
              indices: number[];
              weights: number[];
              lower: number | null;
              upper: number | null;
            } => {
              const columns: ISolveBoundedDisplacementColumn[] = row.indices
                .map(
                  (
                    id: number,
                    j: number,
                  ): { id: number; weight: number } => ({
                    id,
                    weight: row.weights[j],
                  }),
                )
                .filter(
                  ({ weight }: { id: number; weight: number }): boolean =>
                    weight !== 0,
                );
              return {
                ...row,
                indices: columns.map(
                  ({ id }: { id: number; weight: number }): number =>
                    places[id],
                ),
                weights: columns.map(
                  ({ weight }: { id: number; weight: number }): number =>
                    weight,
                ),
              };
            },
          )
          .concat(
            variables.map(
              (
                id: number,
                i: number,
              ): {
                indices: number[];
                weights: number[];
                lower: number;
                upper: number;
              } => ({ ...bounds[id], indices: [i] }),
            ),
          ),
      });
    status = solved.status;
    if (status !== 1)
      throw new Error(
        `Bounded displacement solve failed: status ${status}, residual ${solved.maximumViolation}, rounds ${rounds + 1}.`,
      );
    // Roundoff cannot spend more than the caller's cap or retreat into a support.
    // Recheck all original rows on these exact returned values next iteration.
    travel = input.mass.map((): number => 0);
    for (let i: number = 0; i < variables.length; i++) {
      const id: number = variables[i];
      travel[id] = Math.max(0, Math.min(input.upper[id], solved.primal[i]));
    }
  }
}

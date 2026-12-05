import { admitQuadraticProgram } from "./admitQuadraticProgram";
import { polishQuadraticProgram } from "./polishQuadraticProgram";
import {
  type IAutoMovieQuadraticPolishingResult,
  type IAutoMovieQuadraticRefinementInterval,
  type IAutoMovieQuadraticRefinementNativeCall,
  type IAutoMovieQuadraticRefinementOptions,
  type IAutoMovieQuadraticRefinementResult,
  type IAutoMovieQuadraticRow,
  type IAutoMovieSolveQuadraticProgram,
} from "@automovie/interface";

/** Tell whether two sparse normals have the same indices and weights. */
function sameNormal(
  a: readonly (readonly number[])[],
  b: readonly (readonly number[])[],
): boolean {
  let same: boolean = a.length === b.length;
  for (let column: number = 0; same && column < a.length; column++)
    same =
      a[column]![0] === b[column]![0] && a[column]![1] === b[column]![1];
  return same;
}

/** Read exact interval metadata, leaving rows and caller arrays unchanged. */
function refinementIntervals(
  input: IAutoMovieSolveQuadraticProgram.IInput,
): IAutoMovieQuadraticRefinementInterval[] {
  const groups: IAutoMovieQuadraticRefinementInterval[] = [];
  const normals: number[][][] = input.rows.map(
    (row: IAutoMovieQuadraticRow): number[][] =>
      row.indices
        .map((id: number, column: number): number[] => [
          id,
          row.weights[column],
        ])
        .sort((a: number[], b: number[]): number => a[0] - b[0]),
  );
  // The group of each row: the one of the earliest row with its normal.
  const owned: IAutoMovieQuadraticRefinementInterval[] = [];
  for (const [at, pairs] of normals.entries()) {
    let first: number = 0;
    while (first < at && !sameNormal(normals[first]!, pairs)) first++;
    owned.push(
      first < at
        ? owned[first]!
        : {
            indices: pairs.map((pair: number[]): number => pair[0]),
            weights: pairs.map((pair: number[]): number => pair[1]),
            lower: null,
            upper: null,
            lowerOwner: -1,
            upperOwner: -1,
            originals: [],
          },
    );
  }
  for (let at: number = 0; at < input.rows.length; at++) {
    const row: IAutoMovieQuadraticRow = input.rows[at];
    const group: IAutoMovieQuadraticRefinementInterval = owned[at]!;
    if (group.originals.length === 0) groups.push(group);
    group.originals.push(at);
    if (
      row.lower !== null &&
      (group.lower === null || row.lower > group.lower)
    ) {
      group.lower = row.lower;
      group.lowerOwner = at;
    }
    if (
      row.upper !== null &&
      (group.upper === null || row.upper < group.upper)
    ) {
      group.upper = row.upper;
      group.upperOwner = at;
    }
    if (
      group.lower !== null &&
      group.upper !== null &&
      group.lower > group.upper
    )
      throw new Error(
        "Exact QP interval intersection is empty: " +
          JSON.stringify({
            originals: group.originals,
            lower: group.lower,
            upper: group.upper,
            input,
          }),
      );
  }
  return groups;
}

/** Measure residuals in original row units and signed-dual convention. */
function refinementResiduals(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  primal: readonly number[],
  dual: readonly number[],
): IResidualsResult {
  const gradient: number[] = refinementGradient(input, primal, dual);
  let maximumViolation: number = 0,
    complementarityResidual: number = 0;
  for (let at: number = 0; at < input.rows.length; at++) {
    const row: IAutoMovieQuadraticRow = input.rows[at],
      multiplier: number = dual[at];
    const value: number = row.indices.reduce(
      (sum: number, id: number, column: number): number =>
        sum + row.weights[column] * primal[id],
      0,
    );
    maximumViolation = Math.max(
      maximumViolation,
      row.lower === null ? 0 : row.lower - value,
      row.upper === null ? 0 : value - row.upper,
    );
    complementarityResidual = Math.max(
      complementarityResidual,
      refinementComplementarity(row, value, multiplier),
    );
  }
  let stationarityResidual: number = 0;
  for (const value of gradient)
    stationarityResidual = Math.max(stationarityResidual, Math.abs(value));
  return { maximumViolation, stationarityResidual, complementarityResidual };
}

/** Stationarity gradient shared by admission and numerical correction. */
function refinementGradient(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  primal: readonly number[],
  dual: readonly number[],
): number[] {
  const gradient: number[] = input.linear.map(
    (value: number, column: number): number =>
      value + input.diagonal[column] * primal[column],
  );
  for (let at: number = 0; at < input.rows.length; at++) {
    const row: IAutoMovieQuadraticRow = input.rows[at];
    for (let corner: number = 0; corner < row.indices.length; corner++)
      gradient[row.indices[corner]] += dual[at] * row.weights[corner];
  }
  return gradient;
}

/**
 * Complementarity of a row value and multiplier.
 *
 * Follows the endpoint and null-bound convention, also used to verify dual
 * projection.
 */
function refinementComplementarity(
  row: IAutoMovieSolveQuadraticProgram.IInput["rows"][number],
  value: number,
  multiplier: number,
): number {
  if (row.lower !== null && row.lower === row.upper) return 0;
  const bound: number | null = multiplier >= 0 ? row.upper : row.lower;
  return bound === null
    ? Math.abs(multiplier)
    : Math.abs(multiplier * (value - bound));
}

interface IRefineQuadraticProgramFirst {
  maximumViolation: number;
  stationarityResidual: number;
  complementarityResidual: number;
}

interface IRefineQuadraticProgramAdmitsReading {
  maximumViolation: number;
  stationarityResidual: number;
  complementarityResidual: number;
}

interface IRefineQuadraticProgramReading {
  maximumViolation: number;
  stationarityResidual: number;
  complementarityResidual: number;
}

interface IRefineQuadraticProgramMeasured {
  maximumViolation: number;
  stationarityResidual: number;
  complementarityResidual: number;
}

interface IResidualsResult {
  maximumViolation: number;
  stationarityResidual: number;
  complementarityResidual: number;
}

/**
 * Polish a Solved native diagonal convex QP in original coordinates.
 *
 * Feasible, complementary native values keep their primal while signed-dual
 * corrections seek stationarity; otherwise exact interval intersections supply
 * active endpoint equations. A candidate replaces the native result only when
 * it passes every original KKT condition at the caller's tolerance.
 * AlmostSolved and infeasible results are never promoted. No native re-solve,
 * slack or ridge is added, and one path owns the correction budget.
 *
 * Stellato et al. (2020), section 4:
 * https://cse.lab.imtlucca.it/~bemporad/publications/papers/osqp-paper.pdf
 */
export function refineQuadraticProgram(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  initial: IAutoMovieSolveQuadraticProgram.IResult,
  options: IAutoMovieQuadraticRefinementOptions,
): IAutoMovieQuadraticRefinementResult {
  admitQuadraticProgram(input);
  const count: number = input.diagonal.length;
  if (
    options.tolerance <= 0 ||
    options.maximumRefinements < 0 ||
    initial.primal.length !== count ||
    initial.dual.length !== input.rows.length
  )
    throw new Error(
      "QP refinement needs complete values and an explicit work budget.",
    );
  const primal: number[] = initial.primal.slice(),
    dual: number[] = initial.dual.slice();

  const groups: IAutoMovieQuadraticRefinementInterval[] =
    refinementIntervals(input);
  const first: IRefineQuadraticProgramFirst = refinementResiduals(
    input,
    primal,
    dual,
  );
  const nativeCalls: IAutoMovieQuadraticRefinementNativeCall[] = [
    {
      status: initial.status,
      iterations: initial.iterations,
      primalResidual: initial.primalResidual,
      dualResidual: initial.dualResidual,
      objective: initial.objective,
      dualObjective: initial.dualObjective,
      gap: Math.abs(initial.objective - initial.dualObjective),
      rows: initial.dual.length,
      primal: initial.status === 1 ? undefined : primal.slice(),
      dual: initial.status === 1 ? undefined : dual.slice(),
    },
  ];
  const base: IAutoMovieQuadraticRefinementResult = {
    primal,
    dual,
    status: initial.status,
    ...first,
    refinements: 0,
    reference: primal.slice(),
    rowGroups: groups.map(
      (group: IAutoMovieQuadraticRefinementInterval): number[] =>
        group.originals.slice(),
    ),
    nativeCalls,
  };
  function admits(reading: IRefineQuadraticProgramAdmitsReading): boolean {
    return (
      reading.maximumViolation <= options.tolerance &&
      reading.stationarityResidual <= options.tolerance &&
      reading.complementarityResidual <= options.tolerance
    );
  }
  if (
    initial.status !== 1 ||
    options.maximumRefinements === 0 ||
    admits(first)
  )
    return base;
  const polishing: IAutoMovieQuadraticPolishingResult =
    polishQuadraticProgram(
      input,
      initial,
      options,
      groups,
      (
        candidatePrimal: readonly number[],
        candidateDual: readonly number[],
      ): number => {
        const reading: IRefineQuadraticProgramReading = refinementResiduals(
          input,
          candidatePrimal,
          candidateDual,
        );
        return Math.max(
          reading.maximumViolation,
          reading.stationarityResidual,
          reading.complementarityResidual,
        );
      },
      (
        candidatePrimal: readonly number[],
        candidateDual: readonly number[],
      ): number[] =>
        refinementGradient(input, candidatePrimal, candidateDual),
      (row: number, value: number, multiplier: number): number =>
        refinementComplementarity(input.rows[row], value, multiplier),
      first.maximumViolation <= options.tolerance &&
        first.complementarityResidual <= options.tolerance,
    );
  base.refinements = polishing.iterations;
  const measured: IRefineQuadraticProgramMeasured = refinementResiduals(
    input,
    polishing.primal,
    polishing.dual,
  );
  if (admits(measured)) {
    polishing.accepted = true;
    polishing.reason = "Every original numerical KKT condition passed.";
    return {
      ...base,
      primal: polishing.primal.slice(),
      dual: polishing.dual.slice(),
      ...measured,
      polishing,
    };
  }
  return { ...base, polishing };
}

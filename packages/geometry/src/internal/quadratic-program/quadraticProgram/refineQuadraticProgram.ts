import type {
  IAutoMovieQuadraticPolishingResult,
} from "../../../math/algebra/IAutoMovieQuadraticPolishingResult";
import type {
  IAutoMovieQuadraticRefinementInterval,
} from "../../../math/algebra/IAutoMovieQuadraticRefinementInterval";
import type {
  IAutoMovieQuadraticRefinementNativeCall,
} from "../../../math/algebra/IAutoMovieQuadraticRefinementNativeCall";
import type {
  IAutoMovieQuadraticRefinementOptions,
} from "../../../math/algebra/IAutoMovieQuadraticRefinementOptions";
import type {
  IAutoMovieQuadraticRefinementResult,
} from "../../../math/algebra/IAutoMovieQuadraticRefinementResult";
import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";
import type { IQuadraticRefinementResiduals } from "./IQuadraticRefinementResiduals";
import { admitQuadraticProgram } from "./admitQuadraticProgram";
import { admitsQuadraticRefinement } from "./admitsQuadraticRefinement";
import { measureQuadraticRefinementResiduals } from "./measureQuadraticRefinementResiduals";
import { polishQuadraticProgram } from "./polishQuadraticProgram";
import { readQuadraticRefinementComplementarity } from "./readQuadraticRefinementComplementarity";
import { readQuadraticRefinementGradient } from "./readQuadraticRefinementGradient";
import { readQuadraticRefinementIntervals } from "./readQuadraticRefinementIntervals";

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
  admitRefinement(options, initial, count, input.rows.length);
  const primal: number[] = initial.primal.slice(),
    dual: number[] = initial.dual.slice();

  const groups: IAutoMovieQuadraticRefinementInterval[] =
    readQuadraticRefinementIntervals(input);
  const first: IQuadraticRefinementResiduals =
    measureQuadraticRefinementResiduals(input, primal, dual);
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
  if (
    initial.status !== 1 ||
    options.maximumRefinements === 0 ||
    admitsQuadraticRefinement(first, options.tolerance)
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
        const reading: IQuadraticRefinementResiduals =
          measureQuadraticRefinementResiduals(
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
        readQuadraticRefinementGradient(input, candidatePrimal, candidateDual),
      (row: number, value: number, multiplier: number): number =>
        readQuadraticRefinementComplementarity(
          input.rows[row],
          value,
          multiplier,
        ),
      first.maximumViolation <= options.tolerance &&
        first.complementarityResidual <= options.tolerance,
    );
  base.refinements = polishing.iterations;
  const measured: IQuadraticRefinementResiduals =
    measureQuadraticRefinementResiduals(
      input,
      polishing.primal,
      polishing.dual,
    );
  if (admitsQuadraticRefinement(measured, options.tolerance)) {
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

function admitRefinement(
  options: IAutoMovieQuadraticRefinementOptions,
  initial: IAutoMovieSolveQuadraticProgram.IResult,
  variables: number,
  rows: number,
): void {
  if (
    options.tolerance > 0 &&
    Number.isSafeInteger(options.maximumRefinements) &&
    options.maximumRefinements >= 0 &&
    initial.primal.length === variables &&
    initial.dual.length === rows
  ) return;
  throw new Error(
    "QP refinement needs complete values and an explicit work budget.",
  );
}

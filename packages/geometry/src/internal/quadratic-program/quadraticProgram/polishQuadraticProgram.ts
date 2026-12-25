import { type IAutoMovieQuadraticRow } from "@automovie/interface";

import type {
  IAutoMovieQuadraticPolishingResult,
} from "../../../math/algebra/IAutoMovieQuadraticPolishingResult";
import type {
  IAutoMovieQuadraticRefinementInterval,
} from "../../../math/algebra/IAutoMovieQuadraticRefinementInterval";
import type {
  IAutoMovieQuadraticRefinementOptions,
} from "../../../math/algebra/IAutoMovieQuadraticRefinementOptions";
import type {
  IAutoMovieQuadraticWorkingSetStep,
} from "../../../math/algebra/IAutoMovieQuadraticWorkingSetStep";
import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";
import { adjacentFloat64 } from "../../binary64/binary64Operations";
import type { IQuadraticWorkingRow } from "./IQuadraticWorkingRow";
import { solveQuadraticWorkingSetStep } from "./solveQuadraticWorkingSetStep";

/**
 * Prepare a correction near an unchanged native primal and signed dual. When
 * the independent original-row owner has already admitted feasibility and
 * complementarity, retain that primal and cyclically minimize stationarity's
 * squared Euclidean norm over each signed-dual coordinate. Its box comes from
 * the same original equality, null-bound and complementarity predicate;
 * native multipliers need no initial global clipping. Original full-row KKT
 * alone admits the result, and Euclidean decrease guarantees no infinity-norm
 * success or convergence within the caller's finite work budget.
 *
 * Wright (2015), sections 1.1-1.2, treats box constraints by coordinate
 * indicators and exact scalar minimization: https://arxiv.org/pdf/1502.04759
 * A different native residual signature instead selects joint correction.
 * Neither problem phase names nor particular original rows select the method.
 * Each started dual sweep or working solve consumes that one unchanged
 * budget.
 *
 * The refinement owner supplies exact coefficient groups and their interval
 * intersections. Only identical sparse A rows share an equation:
 * proportional, differently signed or differently scaled rows remain
 * separate. Their active endpoint is the strongest original lower/upper
 * owner, so nested copies cannot demand incompatible endpoint equations for
 * the same affine value.
 *
 * The sum of original signed multipliers is the group multiplier because the
 * coefficients are identical. Corrections preserve that equation and restore
 * its signed multiplier to the original endpoint owner. A point intersection
 * allows a free multiplier: its sign chooses the lower or upper owner,
 * including point intersections formed by separate one-sided inequalities.
 * Every original row stays in independent final admission; grouping is no
 * deleted QP constraint.
 *
 * Joint correction uses a changing independent working basis. Its native
 * start must be feasible on every original row within the unchanged caller
 * threshold; initial inequalities must also be practically active at that
 * threshold. This is an explicit finite-arithmetic premise, not an exact
 * feasible-point theorem. Wrong-sign working multipliers leave the basis;
 * every original row can block a primal step and supply its exact endpoint
 * owner. Structural zero equalities compress exactly; other unresolved
 * dependence refuses without row deletion. QR solves the unchanged PSD
 * objective on the working null space. Flat descent needs a finite
 * original-row blocker; rank uncertainty preserves native state. Each
 * attempted working solve shares the same finite budget as dual sweeps. Gill
 * and Wong (2014), sections 2-3, describe independent working bases,
 * sign-aware changes and blocking constraints:
 * https://www.ccom.ucsd.edu/~peg/papers/genqp.pdf No shifted/penalized
 * feasibility phase, extra native solve or convergence guarantee is supplied
 * here. A trial is adopted only after original full KKT. Before a flat step,
 * a separate working-normal dual estimate is paired with its own affine
 * origin and measured by that same original full-row owner. Nonzero projected
 * scalars introduce no new stopping epsilon. A failed normal candidate
 * neither replaces the live flat state nor supplies optimum sign departures;
 * finite objective and native status remain with the final refiner.
 *
 * @param groups Refiner-owned exact coefficient groups with original endpoint
 *   owners and complete original ordinals; inputs have passed its
 *   intersection check.
 * @param readMerit Original full-row KKT maximum, owned by the refinement
 *   caller.
 * @param readGradient Original stationarity measurement, owned by that
 *   caller.
 * @param readComplementarity Original signed/null/equality predicate, owned
 *   by that caller.
 * @param fixedPrimalEligible Original native feasibility and complementarity
 *   already pass.
 * @throws {Error} When `options.maximumRefinements` is not a nonnegative safe
 *   integer, the budget both correction loops count against.
 */
export function polishQuadraticProgram(
  input: IAutoMovieSolveQuadraticProgram.IInput,
  native: IAutoMovieSolveQuadraticProgram.IResult,
  options: IAutoMovieQuadraticRefinementOptions,
  groups: readonly IAutoMovieQuadraticRefinementInterval[],
  readMerit: (primal: readonly number[], dual: readonly number[]) => number,
  readGradient: (
    primal: readonly number[],
    dual: readonly number[],
  ) => number[],
  readComplementarity: (
    row: number,
    value: number,
    multiplier: number,
  ) => number,
  fixedPrimalEligible: boolean,
): IAutoMovieQuadraticPolishingResult {
  let primal: number[] = native.primal.slice(),
    dual: number[] = native.dual.slice();
  const activeRows: number[][] = [];
  const stepSizes: number[] = [],
    merits: number[] = [];
  const dualUpdates: number[] = [];
  const linearResiduals: number[] = [],
    jointMerits: number[] = [];
  const workingRanks: number[] = [],
    workingChanges: string[] = [];
  const method: "fixed-primal-dual" | "interval-joint" = fixedPrimalEligible
    ? "fixed-primal-dual"
    : "interval-joint";
  let iterations: number = 0,
    dualPasses: number = 0;
  function result(
    reason: string,
    trialPrimal?: readonly number[],
    trialDual?: readonly number[],
  ): IAutoMovieQuadraticPolishingResult {
    return {
      accepted: false,
      primal,
      dual,
      iterations,
      activeRows,
      stepSizes,
      merits,
      method,
      dualPasses,
      dualUpdates,
      linearResiduals,
      jointMerits,
      workingRanks,
      workingChanges,
      trialPrimal: trialPrimal?.slice(),
      trialDual: trialDual?.slice(),
      reason,
    };
  }
  // Every sweep and working solve counts against this one budget, which is
  // what bounds both correction loops; an infinite count would bound
  // neither. The admission is the refinement owner's own rule for the count.
  if (
    !Number.isSafeInteger(options.maximumRefinements) ||
    options.maximumRefinements < 0
  )
    throw new Error(
      "polishAutoMovieQuadraticProgram: maximumRefinements must be a nonnegative safe integer",
    );
  if (native.status !== 1)
    return result("The original native solve is not Solved.");
  if (options.maximumRefinements === 0) {
    return result("The caller supplied no polishing work budget.");
  }
  let merit: number = readMerit(primal, dual);
  if (merit < 0) {
    return result("The original full-row KKT merit is not representable.");
  }
  merits.push(merit);
  if (fixedPrimalEligible) {
    // Already admitted primal/complementarity need no global dual clipping.
    // Each scalar minimizer stays in that original row's complementarity box.
    while (iterations < options.maximumRefinements) {
      iterations++;
      dualPasses++;
      dualUpdates.push(0);
      const gradient: number[] = readGradient(primal, dual);

      for (let at: number = 0; at < input.rows.length; at++) {
        const row: IAutoMovieQuadraticRow = input.rows[at];
        let value: number = 0,
          maximum: number = 0;
        for (let corner: number = 0; corner < row.indices.length; corner++) {
          const coefficient: number = row.weights[corner];
          value += coefficient * primal[row.indices[corner]];
          maximum = Math.max(maximum, Math.abs(coefficient));
        }

        if (maximum === 0) continue;
        let squared: number = 0,
          projection: number = 0;
        for (let corner: number = 0; corner < row.indices.length; corner++) {
          const normalized: number = row.weights[corner] / maximum;
          squared += normalized * normalized;
          projection += normalized * gradient[row.indices[corner]];
        }
        const correction: number = -(projection / squared) / maximum;

        function limit(bound: number | null): number {
          return bound === null
            ? options.tolerance
            : value === bound
              ? Infinity
              : options.tolerance / Math.abs(value - bound);
        }
        const equality: boolean =
          row.lower !== null && row.lower === row.upper;
        const lower: number = equality ? -Infinity : -limit(row.lower);
        const upper: number = equality ? Infinity : limit(row.upper);
        let candidate: number = Math.max(
          lower,
          Math.min(upper, dual[at] + correction),
        );

        if (readComplementarity(at, value, candidate) > options.tolerance) {
          if (candidate === 0) {
            return result(
              "The original complementarity predicate rejects zero dual.",
            );
          }
          // An upward-rounded quotient can cross the original product bound.
          // One adjacent finite Float64 toward zero is independently checked.
          candidate = adjacentFloat64(
            candidate,
            candidate < 0,
          );
          if (readComplementarity(at, value, candidate) > options.tolerance) {
            return result(
              "The rounded original complementarity interval is not representable.",
            );
          }
        }
        const change: number = candidate - dual[at];
        if (change === 0) continue;
        dual[at] = candidate;
        dualUpdates[dualUpdates.length - 1]++;
        // The sparse difference updates the algorithm's working gradient;
        // the refinement owner remeasures the full original formula each pass.
        for (let corner: number = 0; corner < row.indices.length; corner++)
          gradient[row.indices[corner]] += row.weights[corner] * change;
      }
      merit = readMerit(primal, dual);
      merits.push(merit);
      if (merit < 0) {
        return result(
          "The original fixed-primal KKT merit is not representable.",
        );
      }
      if (merit <= options.tolerance) {
        return result(
          "The original fixed-primal full-row KKT reached the caller's threshold.",
        );
      }
      if (dualUpdates[dualUpdates.length - 1] === 0) {
        return result(
          "No represented original signed-dual coordinate changed.",
        );
      }
    }
    return result(
      "The caller's original dual correction work budget was exhausted.",
    );
  }
  function valueOf(
    row: IAutoMovieQuadraticRow,
    values: readonly number[],
  ): number {
    let value: number = 0;
    for (let at: number = 0; at < row.indices.length; at++)
      value += row.weights[at] * values[row.indices[at]];
    return value;
  }
  function feasible(values: readonly number[]): boolean {
    return input.rows.every((row: IAutoMovieQuadraticRow): boolean => {
      const value: number = valueOf(row, values);
      return (
        (row.lower === null || row.lower - value <= options.tolerance) &&
        (row.upper === null || value - row.upper <= options.tolerance)
      );
    });
  }
  if (!feasible(native.primal)) {
    return result("working-set-native-start-not-practically-feasible");
  }
  // The working rows in the order they entered, and each group's own one.
  const working: IQuadraticWorkingRow[] = [];
  const entered: (IQuadraticWorkingRow | undefined)[] = groups.map(
    (): undefined => undefined,
  );
  let objectiveScale: number = 1;
  for (const value of input.diagonal)
    objectiveScale = Math.max(objectiveScale, value);
  for (const [place, group] of groups.entries()) {
    const value: number = valueOf(group, native.primal);
    let squared: number = 0;
    for (const coefficient of group.weights)
      squared += coefficient * coefficient;
    const multiplier: number = group.originals.reduce(
      (sum: number, at: number): number => sum + native.dual[at],
      0,
    );
    const shift: number = (multiplier * squared) / objectiveScale;

    const point: boolean =
      group.lower !== null && group.lower === group.upper;
    const lower: boolean =
      group.lower !== null &&
      (point || shift < group.lower - value) &&
      Math.abs(value - group.lower) <= options.tolerance;
    const upper: boolean =
      group.upper !== null &&
      shift > group.upper - value &&
      Math.abs(value - group.upper) <= options.tolerance;
    if (point || lower || upper) {
      const bound: number | null = lower || point ? group.lower : group.upper;
      if (bound === null) {
        return result("working-set-selected-endpoint-is-unbounded");
      }
      const row: IQuadraticWorkingRow = {
        place,
        group,
        bound,
        owner: lower || point ? group.lowerOwner : group.upperOwner,
        free: point,
      };
      working.push(row);
      entered[place] = row;
    }
  }
  function restoreDual(multipliers: readonly number[]): number[] {
    const restored: number[] = new Array<number>(input.rows.length).fill(0);
    for (const [at, row] of working.entries()) {
      const multiplier: number = multipliers[at];
      const owner: number = row.free
        ? multiplier >= 0
          ? row.group.upperOwner
          : row.group.lowerOwner
        : row.owner;
      restored[owner] += multiplier;
    }
    return restored;
  }
  let trialPrimal: number[] = native.primal.slice();
  let trialDual: number[] = native.dual.slice();
  while (iterations < options.maximumRefinements) {
    activeRows.push(
      working.map(({ owner }: IQuadraticWorkingRow): number => owner),
    );
    iterations++;
    const solved: IAutoMovieQuadraticWorkingSetStep =
      solveQuadraticWorkingSetStep(
        input.diagonal,
        input.linear,
        working.map(
          ({ owner }: IQuadraticWorkingRow): IAutoMovieQuadraticRow =>
            input.rows[owner],
        ),
        working.map(({ bound }: IQuadraticWorkingRow): number => bound),
        working.map(({ free }: IQuadraticWorkingRow): boolean => free),
        trialPrimal,
      );
    workingRanks.push(solved.basis.rank);
    if (solved.refusal !== null) {
      return result(solved.refusal, trialPrimal, trialDual);
    }
    const normalOrigin: readonly number[] | null = solved.origin;
    const normalMultipliers: readonly number[] | null = solved.normalDual;
    if (
      solved.flatDirection !== null &&
      normalOrigin !== null &&
      normalMultipliers !== null
    ) {
      const normalDual: number[] = restoreDual(normalMultipliers);
      const normalMerit: number = readMerit(normalOrigin, normalDual);
      if (normalMerit >= 0) {
        jointMerits.push(normalMerit);
        if (normalMerit <= options.tolerance) {
          primal = normalOrigin.slice();
          dual = normalDual.slice();
          merits.push(normalMerit);
          trialPrimal = primal.slice();
          trialDual = dual.slice();
          return result(
            "The original full-row normal candidate reached the caller's threshold.",
            trialPrimal,
            trialDual,
          );
        }
      }
    }
    if (solved.primal === null && solved.flatDirection === null) {
      return result(
        "working-set-no-primal-or-flat-direction",
        trialPrimal,
        trialDual,
      );
    }
    const preceding: readonly number[] = trialPrimal;
    const target: number[] | null = solved.primal;
    const flat: number[] | null = solved.flatDirection;
    let direction: number[];
    if (target !== null)
      direction = target.map(
        (value: number, at: number): number => value - preceding[at],
      );
    else if (flat !== null) direction = flat.slice();
    else {
      return result("working-set-no-direction", trialPrimal, trialDual);
    }

    let step: number = flat === null ? 1 : Infinity;
    let blocking: IQuadraticWorkingRow | null = null;
    // Working endpoints are enforced by the affine solve; every other endpoint
    // blocks. Every original row independently measures feasibility afterward.
    for (const [place, group] of groups.entries()) {
      if (group.lower !== null && group.lower === group.upper) continue;
      const value: number = valueOf(group, preceding),
        travel: number = valueOf(group, direction);
      const bound: number | null =
        travel < 0 ? group.lower : travel > 0 ? group.upper : null;
      if (bound === null) continue;
      if (entered[place]?.bound === bound) continue;
      const ratio: number = Math.max(0, (bound - value) / travel);
      // A positive infinite quotient is beyond every finite step, not a lost
      // constraint: the original complete-row feasibility is still remeasured.
      if (ratio === Infinity) continue;
      if (ratio < step) {
        step = ratio;
        blocking = {
          place,
          group,
          bound,
          owner: travel < 0 ? group.lowerOwner : group.upperOwner,
          free: false,
        };
      }
    }
    // A flat descent that no endpoint blocks keeps its unbounded step.
    if (step === Infinity) {
      return result(
        "working-set-flat-descent-has-no-finite-blocker",
        trialPrimal,
        trialDual,
      );
    }
    const next: number[] = preceding.map(
      (value: number, at: number): number => value + step * direction[at],
    );
    if (!feasible(next)) {
      return result(
        "working-set-original-row-feasibility-refused",
        trialPrimal,
        trialDual,
      );
    }
    trialPrimal = next;
    stepSizes.push(step);
    if (solved.dual !== null) {
      trialDual = restoreDual(solved.dual);
      const measured: number = readMerit(trialPrimal, trialDual);
      jointMerits.push(measured);
      if (measured < 0) {
        return result(
          "working-set-original-KKT-not-representable",
          trialPrimal,
          trialDual,
        );
      }
      const gradient: number[] = readGradient(trialPrimal, trialDual);
      let residual: number = 0;
      for (const value of gradient)
        residual = Math.max(residual, Math.abs(value));
      for (const { owner, bound } of working)
        residual = Math.max(
          residual,
          Math.abs(valueOf(input.rows[owner], trialPrimal) - bound),
        );
      linearResiduals.push(residual);
      if (measured <= options.tolerance) {
        primal = trialPrimal.slice();
        dual = trialDual.slice();
        merits.push(measured);
        return result(
          "The original full-row working-set KKT reached the caller's threshold.",
          trialPrimal,
          trialDual,
        );
      }
    }
    // At the feasible working optimum, a wrong-sign multiplier releases its
    // inequality. A blocked direction instead adds its blocking endpoint first.
    if (blocking === null && solved.dual !== null) {
      let leaving: number = -1,
        wrong: number = options.tolerance;
      for (const [at, row] of working.entries()) {
        if (row.free) continue;
        const violation: number =
          row.owner === row.group.lowerOwner
            ? solved.dual[at]
            : -solved.dual[at];
        if (violation > wrong) {
          wrong = violation;
          leaving = at;
        }
      }
      if (leaving !== -1) {
        const left: IQuadraticWorkingRow = working[leaving];
        workingChanges.push("leave-wrong-sign:" + left.owner);
        working.splice(leaving, 1);
        entered[left.place] = undefined;
        continue;
      }
    }
    if (blocking === null) {
      return result(
        "working-set-candidate-failed-original-KKT-without-a-blocker",
        trialPrimal,
        trialDual,
      );
    }
    if (entered[blocking.place] !== undefined) {
      return result(
        "working-set-existing-endpoint-blocked-represented-progress",
        trialPrimal,
        trialDual,
      );
    }
    working.push(blocking);
    entered[blocking.place] = blocking;
    workingChanges.push("enter-blocking:" + blocking.owner);
  }
  return result(
    "The original working-set correction budget was exhausted.",
    trialPrimal,
    trialDual,
  );
}

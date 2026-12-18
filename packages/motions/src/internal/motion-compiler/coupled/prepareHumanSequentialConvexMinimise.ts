import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

/**
 * Minimise with `BasicTrustRegionSQP::optimize` of tesseract-robotics/trajopt
 * 23335de0, `trajopt_sco/src/optimizers.cpp`.
 *
 * Every constraint has its own merit coefficient, and only the coefficients of
 * violated constraints grow. A convex model that cannot be solved is tried again
 * in smaller boxes before the solve fails.
 *
 * @param problem The problem.
 * @param parameters The loop's parameters.
 * @returns The reader of the last iterate taken, from a start.
 */
export function prepareHumanSequentialConvexMinimise<
  X,
  E extends IAutoMovieMotionHumanSequentialConvex.IEvaluation,
  S = undefined,
>(
  problem: IProblem<X, E, S>,
  parameters: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters>,
): (start: X) => IAutoMovieMotionHumanSequentialConvex.IResult<X, E> {
  return (start: X): IAutoMovieMotionHumanSequentialConvex.IResult<X, E> => {
    const x: X = problem.closest(start);
    const current: E = problem.evaluate(x);
    let coefficients: number[] = current.violations.map(
      (): number => parameters.meritErrorCoeff,
    );
    let at: ISqp<X, E, S> = {
      x,
      current,
      box: parameters.trustBoxSize,
      state: undefined,
      status: "converged",
    };
    for (
      let increases: number = 0;
      increases < parameters.maxMeritCoeffIncreases;
      ++increases
    ) {
      at = descend(problem, parameters, at, coefficients);
      if (at.status !== "converged") return finish(at, coefficients);
      if (met(at.current, parameters)) return finish(at, coefficients);
      const { violations }: E = at.current;
      coefficients = coefficients.map((coefficient: number, i: number): number =>
        !parameters.inflateConstraintsIndividually ||
        violations[i]! > parameters.cntTolerance
          ? coefficient * parameters.meritCoeffIncreaseRatio
          : coefficient,
      );
      at = {
        ...at,
        box: Math.max(
          at.box,
          (parameters.minTrustBoxSize / parameters.trustShrinkRatio) * 1.5,
        ),
      };
    }
    return finish({ ...at, status: "penaltyIterationLimit" }, coefficients);
  };
}

/** The SQP loop at one set of merit coefficients. */
function descend<
  X,
  E extends IAutoMovieMotionHumanSequentialConvex.IEvaluation,
  S,
>(
  problem: IProblem<X, E, S>,
  parameters: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters>,
  from: ISqp<X, E, S>,
  coefficients: readonly number[],
): ISqp<X, E, S> {
  let { x, current, box, state }: ISqp<X, E, S> = from;
  for (let iter: number = 1;; ++iter) {
    const model: IModel<X, S> = problem.convexify(
      x,
      current,
      coefficients,
      state,
    );
    state = model.state;
    const oldMerit: number = merit(current, coefficients);
    let failures: number = 0;
    while (box >= parameters.minTrustBoxSize) {
      const step: IStep<X, S> = model.solve(box, state);
      state = step.state;
      if (step.failed) {
        if (failures >= parameters.maxQpSolverFailures)
          return { x, current, box, state, status: "failed" };
        box =
          failures === parameters.maxQpSolverFailures - 1
            ? parameters.minTrustBoxSize
            : box * parameters.trustShrinkRatio;
        ++failures;
        continue;
      }
      const approxMeritImprove: number = oldMerit - step.merit;
      if (
        approxMeritImprove < parameters.minApproxImprove ||
        approxMeritImprove / Math.max(Math.abs(oldMerit), MERIT_DENOMINATOR) <
          parameters.minApproxImproveFrac
      )
        return { x, current, box, state, status: "converged" };
      const next: E = problem.evaluate(step.trial);
      const exactMeritImprove: number = oldMerit - merit(next, coefficients);
      if (
        exactMeritImprove < 0 ||
        exactMeritImprove / approxMeritImprove <
          parameters.improveRatioThreshold
      )
        box *= parameters.trustShrinkRatio;
      else {
        x = step.trial;
        current = next;
        box *= parameters.trustExpandRatio;
        break;
      }
    }
    if (box < parameters.minTrustBoxSize)
      return { x, current, box, state, status: "converged" };
    if (iter >= parameters.maxIter)
      return {
        x,
        current,
        box,
        state,
        status: met(current, parameters) ? "converged" : "scoIterationLimit",
      };
  }
}

/** Costs plus each violation at its coefficient. */
function merit(
  { objective, violations }: IAutoMovieMotionHumanSequentialConvex.IEvaluation,
  coefficients: readonly number[],
): number {
  return violations.reduce(
    (sum: number, violation: number, i: number): number =>
      sum + violation * coefficients[i]!,
    objective,
  );
}

/** Whether every constraint is met to the tolerance. */
function met(
  { violations }: IAutoMovieMotionHumanSequentialConvex.IEvaluation,
  { cntTolerance }: Readonly<IAutoMovieMotionHumanSequentialConvex.IParameters>,
): boolean {
  return violations.every(
    (violation: number): boolean => violation < cntTolerance,
  );
}

function finish<X, E, S>(
  { x, current, status }: ISqp<X, E, S>,
  coefficients: readonly number[],
): IAutoMovieMotionHumanSequentialConvex.IResult<X, E> {
  return { x, evaluation: current, status, coefficients };
}

/** `optimize` floors the merit it divides an improvement by. */
const MERIT_DENOMINATOR: number = 1e-12;

/** The problem, whose models hand one solve's state to the next. */
interface IProblem<
  X,
  E extends IAutoMovieMotionHumanSequentialConvex.IEvaluation,
  S,
> {
  closest(x: X): X;

  evaluate(x: X): E;

  convexify(
    x: X,
    evaluation: E,
    coefficients: readonly number[],
    state: S | undefined,
  ): IModel<X, S>;
}

interface IModel<X, S> {
  /** The state its first solve takes. */
  state?: S;

  solve(box: number, state: S | undefined): IStep<X, S>;
}

interface IStep<X, S> extends IAutoMovieMotionHumanSequentialConvex.IStep<X> {
  /** The state it leaves. */
  state?: S;
}

/** Where an SQP loop starts and where it leaves the solve. */
interface ISqp<X, E, S> {
  x: X;
  current: E;
  box: number;
  state: S | undefined;
  status: IAutoMovieMotionHumanSequentialConvex.Status;
}

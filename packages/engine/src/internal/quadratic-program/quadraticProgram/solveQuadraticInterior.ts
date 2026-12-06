import type { QuadraticData } from "./QuadraticData";
import { createQuadraticFactor } from "./createQuadraticFactor";
import type { IQuadraticResiduals } from "./IQuadraticResiduals";
import { createQuadraticResiduals } from "./createQuadraticResiduals";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import { measureQuadraticIterate } from "./measureQuadraticIterate";
import { createQuadraticStepWorkspace } from "./createQuadraticStepWorkspace";
import type { IQuadraticStepSchur } from "./IQuadraticStepSchur";
import { prepareQuadraticStepSchur } from "./prepareQuadraticStepSchur";
import { solveQuadraticStepWithSchur } from "./solveQuadraticStepWithSchur";
import { createQuadraticDirection } from "./createQuadraticDirection";
import { advanceQuadraticInterior } from "./advanceQuadraticInterior";
import type { IQuadraticProgress } from "./IQuadraticProgress";
import { readQuadraticInteriorConvergence } from "./readQuadraticInteriorConvergence";
import { readQuadraticInteriorStepLength } from "./readQuadraticInteriorStepLength";
import { shiftQuadraticInterior } from "./shiftQuadraticInterior";
import {
  type IAutoMovieCreateQuadraticFactor,
  type IAutoMovieMeasureQuadraticState,
  type IAutoMovieQuadraticState,
  type IAutoMovieSolveQuadraticKernel,
} from "@automovie/interface";
import type { IQuadraticFactor } from "../IQuadraticFactor";
import type { IQuadraticIterationFactor } from "../IQuadraticIterationFactor";
import type { QuadraticFactorSolve } from "../QuadraticFactorSolve";
import { addCompensatedProduct } from "../addCompensatedProduct";

/**
 * Solve an equilibrated conic program by homogeneous predictor-corrector.
 *
 * Follows Goulart and Chen (2024), sections 2-3, with a cold start. Full
 * termination needs 1e-9 feasibility and gap; other criteria keep Clarabel
 * 0.11.1 meanings, with reduced accuracy as status 4. `initialSolve` factors
 * the program with a zero equality and unit nonnegative diagonal; `null`
 * records a failed factorization.
 *
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/solver.rs}
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/variables.rs}
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/info.rs}
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/settings.rs}
 */
export function solveQuadraticInterior(
  data: QuadraticData,
  workspace: Float64Array,
  originalCount: number,
  factor: IAutoMovieCreateQuadraticFactor.IResult | IQuadraticFactor = createQuadraticFactor(data),
  initialSolve?: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]>,
): IAutoMovieSolveQuadraticKernel.IResult {
  const state: IAutoMovieQuadraticState = {
    x: workspace.subarray(0, data.n),
    s: workspace.subarray(data.n, data.n + data.m),
    z: workspace.subarray(data.n + data.m, data.n + 2 * data.m),
    tau: 1,
    kappa: 1,
  };
  const h: Float64Array = new Float64Array(data.m);
  const applied: Float64Array = new Float64Array(2);
  h.fill(1, data.equalities);
  const constantRhs: Float64Array = new Float64Array(data.n + data.m);
  for (let column: number = 0; column < data.n; column++)
    constantRhs[column] = -data.q[column]!;
  constantRhs.set(data.b, data.n);
  const initialize: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]> =
    initialSolve === undefined ? factor.update(h) : initialSolve;
  const initial: Float64Array | undefined = initialize?.(constantRhs);
  if (initial === undefined)
    return {
      status: 9,
      iterations: 0,
      primalResidual: NaN,
      dualResidual: NaN,
      objective: NaN,
      dualObjective: NaN,
      primal: new Array<number>(data.n).fill(NaN),
      dual: new Array<number>(originalCount).fill(NaN),
    };
  // The zero cone has a fixed zero diagonal. Its factor and the constant
  // Newton right-hand side are the same as at initialization.
  const equalitiesOnly: boolean = data.equalities === data.m;
  let iterationFactor: IQuadraticIterationFactor | undefined;
  let status: number = 0;
  state.x.set(initial.subarray(0, data.n));
  state.z.set(initial.subarray(data.n));
  for (let row: number = data.equalities; row < data.m; row++)
    state.s[row] = -state.z[row]!;
  shiftQuadraticInterior(state.s, data.equalities);
  shiftQuadraticInterior(state.z, data.equalities);
  let iterations: number = 0;
  // Clarabel.rs b6aa042, core/solver.rs keeps residuals, both step buffers
  // and the recovery iterate live for the solve. Public calls own their
  // own destinations, and no matrix, residual or direction crosses solves.
  const residuals: IQuadraticResiduals = createQuadraticResiduals(data);
  let step: IQuadraticStepWorkspace | undefined;
  let reading: IAutoMovieMeasureQuadraticState.IResult =
    measureQuadraticIterate(data, state, residuals);
  let previous: IAutoMovieQuadraticState | undefined;
  let prior: IQuadraticProgress | undefined;
  let restored: IQuadraticProgress | undefined;
  while (status === 0) {
    status = readQuadraticInteriorConvergence(reading, false);
    if (status !== 0) break;
    if (
      prior !== undefined &&
      previous !== undefined &&
      iterations > 1 &&
      (reading.dualResidual > prior.dualResidual ||
        reading.primalResidual > prior.primalResidual) &&
      ((reading.ratio < 100 * Number.EPSILON &&
        (prior.gap < 1e-9 || prior.relativeGap < 1e-9)) ||
        (reading.ratio < 1 &&
          ((reading.dualResidual > 1e-7 &&
            reading.dualResidual > 100 * prior.dualResidual) ||
            (reading.primalResidual > 1e-7 &&
              reading.primalResidual > 100 * prior.primalResidual))))
    ) {
      state.x.set(previous.x);
      state.s.set(previous.s);
      state.z.set(previous.z);
      state.tau = previous.tau;
      state.kappa = previous.kappa;
      restored = prior;
      status = 10;
      break;
    }
    if (iterations === 200) {
      status = 7;
      break;
    }
    for (let row: number = data.equalities; row < data.m; row++)
      h[row] = state.s[row]! / state.z[row]!;
    iterations++;
    let solve: QuadraticFactorSolve | null = initialize;
    if (!equalitiesOnly) {
      if ("prepareIteration" in factor) {
        iterationFactor ??= factor.prepareIteration();
        solve = iterationFactor.refactor(h) ? iterationFactor.solve : null;
      } else solve = factor.update(h);
    }
    const constant: Float64Array | undefined = equalitiesOnly
      ? initial
      : solve === null
        ? undefined
        : (iterationFactor?.solveConstant ?? solve)(constantRhs);
    if (solve === null || constant === undefined) {
      status = 9;
      break;
    }
    const mu: number =
      (reading.sz + state.tau * state.kappa) / (data.m - data.equalities + 1);
    const work: IQuadraticStepWorkspace =
      (step ??= createQuadraticStepWorkspace(data));
    let schur: IQuadraticStepSchur | undefined;
    const prepareSchur = (): IQuadraticStepSchur =>
      (schur ??= prepareQuadraticStepSchur(
        data,
        state,
        constant,
        data.edges?.length ? residuals.px : undefined,
        work,
      ));
    const affine: IAutoMovieQuadraticState | undefined =
      solveQuadraticStepWithSchur(
        data,
        state,
        reading,
        solve,
        constant,
        0,
        mu,
        1,
        prepareSchur,
        work,
      );
    if (affine === undefined) {
      status = 9;
      break;
    }
    const affineLength: number = readQuadraticInteriorStepLength(
      state,
      affine,
      data.equalities,
    );
    const sigma: number = (1 - affineLength) ** 3;
    const combined: IAutoMovieQuadraticState | undefined =
      solveQuadraticStepWithSchur(
        data,
        state,
        reading,
        solve,
        constant,
        sigma,
        mu,
        iterations === 1 ? affineLength : 1,
        prepareSchur,
        work,
        affine,
      );
    if (combined === undefined) {
      status = 9;
      break;
    }
    const length: number =
      0.99 * readQuadraticInteriorStepLength(state, combined, data.equalities);
    if (length <= 1e-4) {
      status = 10;
      break;
    }
    previous ??= createQuadraticDirection(data);
    previous.x.set(state.x);
    previous.s.set(state.s);
    previous.z.set(state.z);
    previous.tau = state.tau;
    previous.kappa = state.kappa;
    prior = reading;
    advanceQuadraticInterior(state.x, combined.x, length, applied);
    advanceQuadraticInterior(state.s, combined.s, length, applied);
    advanceQuadraticInterior(state.z, combined.z, length, applied);
    applied[0] = state.tau;
    applied[1] = 0;
    addCompensatedProduct(applied, 0, length, combined.tau);
    state.tau = applied[0]! + applied[1]!;
    applied[0] = state.kappa;
    applied[1] = 0;
    addCompensatedProduct(
      applied,
      0,
      length,
      combined.kappa,
    );
    state.kappa = applied[0]! + applied[1]!;
    reading = measureQuadraticIterate(data, state, residuals);
  }
  const progress: IQuadraticProgress = restored ?? reading;
  if (status === 7 || status === 9 || status === 10)
    status = readQuadraticInteriorConvergence(progress, true) || status;
  const infeasible: boolean =
    status === 2 || status === 3 || status === 5 || status === 6;
  const divisor: number = infeasible ? state.kappa : state.tau;
  const primal: number[] = Array.from(
    state.x,
    (value: number, column: number): number =>
      (value * data.d[column]!) / divisor,
  );
  const dualSums: Float64Array = new Float64Array(2 * originalCount);
  for (let row: number = 0; row < data.m; row++)
    addCompensatedProduct(
      dualSums,
      data.originalRows[row]!,
      (state.z[row]! * data.e[row]!) / divisor / data.c,
      data.signs[row]!,
    );
  const dual: number[] = Array.from(
    { length: originalCount },
    (_: unknown, at: number): number =>
      dualSums[2 * at]! + dualSums[2 * at + 1]!,
  );
  return {
    status,
    iterations,
    primal,
    dual,
    primalResidual: progress.primalResidual,
    dualResidual: progress.dualResidual,
    objective: infeasible ? NaN : progress.objective,
    dualObjective: infeasible ? NaN : progress.dualObjective,
  };
}

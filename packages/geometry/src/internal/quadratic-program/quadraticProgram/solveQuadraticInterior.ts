import { type IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import type { IAutoMovieMeasureQuadraticState } from "../../../math/algebra/IAutoMovieMeasureQuadraticState";
import type { IAutoMovieQuadraticState } from "../../../math/algebra/IAutoMovieQuadraticState";
import type { IAutoMovieSolveQuadraticKernel } from "../../../math/algebra/IAutoMovieSolveQuadraticKernel";
import { powBinary64 } from "../../binary64/binary64Operations";
import type { IQuadraticFactor } from "../IQuadraticFactor";
import type { IQuadraticIterationFactor } from "../IQuadraticIterationFactor";
import type { QuadraticFactorSolve } from "../QuadraticFactorSolve";
import { addCompensatedProduct } from "../addCompensatedProduct";
import type { IQuadraticProgress } from "./IQuadraticProgress";
import type { IQuadraticResiduals } from "./IQuadraticResiduals";
import type { IQuadraticStepSchur } from "./IQuadraticStepSchur";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import type { QuadraticData } from "./QuadraticData";
import { advanceQuadraticInterior } from "./advanceQuadraticInterior";
import { createQuadraticFactor } from "./createQuadraticFactor";
import { measureQuadraticIterate } from "./measureQuadraticIterate";
import { prepareQuadraticStepSchur } from "./prepareQuadraticStepSchur";
import { readQuadraticInteriorConvergence } from "./readQuadraticInteriorConvergence";
import { readQuadraticInteriorStepLength } from "./readQuadraticInteriorStepLength";
import { shiftQuadraticInterior } from "./shiftQuadraticInterior";
import { solveQuadraticStepWithSchur } from "./solveQuadraticStepWithSchur";

/**
 * Solve an equilibrated conic program by homogeneous predictor-corrector.
 *
 * Follows Goulart and Chen (2024), sections 2-3, with a cold start. Full
 * termination uses the public 1e-9 feasibility and gap limits. Other criteria
 * keep Clarabel 0.11.1 meanings, with reduced accuracy as status 4. `initialSolve` factors
 * the program with a zero equality and unit nonnegative diagonal; `null`
 * records a failed factorization.
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the
 * predictor-corrector and its end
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
  suppliedFactor?: IAutoMovieCreateQuadraticFactor.IResult | IQuadraticFactor,
  initialSolve?: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]>,
): IAutoMovieSolveQuadraticKernel.IResult {
  function failedInitialSolve(): IAutoMovieSolveQuadraticKernel.IResult {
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
  }
  if (initialSolve === null) return failedInitialSolve();
  let factor: IAutoMovieCreateQuadraticFactor.IResult | IQuadraticFactor | undefined =
    suppliedFactor;
  const buffers: IInteriorSolveBuffers = buildInteriorSolveBuffers(
    data.n,
    data.m,
    originalCount,
  );
  let iterationFactor: IQuadraticIterationFactor | undefined;
  try {
    const n: number = data.n;
    const m: number = data.m;
    const equalities: number = data.equalities;
    const state: IAutoMovieQuadraticState = {
      x: workspace.subarray(0, n),
      s: workspace.subarray(n, n + m),
      z: workspace.subarray(n + m, n + 2 * m),
      tau: 1,
      kappa: 1,
    };
    const {
      h,
      applied,
      constantRhs,
      residuals,
      step: work,
      previous,
      dualTails,
      previousDualTails,
      dualSums,
      readingA,
      readingB,
      schur: schurResult,
    } = buffers;
    if (equalities > 0) {
      h.fill(0, 0, equalities);
      work.offset.fill(0, 0, equalities);
      work.direction.s.fill(0, 0, equalities);
    }
    h.fill(1, equalities);
    for (let column: number = 0; column < n; column++)
      constantRhs[column] = -data.q[column]!;
    constantRhs.set(data.b, n);
    const initialize: ReturnType<IAutoMovieCreateQuadraticFactor.IResult["update"]> =
      initialSolve ?? (factor ??= createQuadraticFactor(data)).update(h);
    const initial: Float64Array | undefined = initialize?.(constantRhs);
    if (initial === undefined) return failedInitialSolve();
    // The zero cone has a fixed zero diagonal. Its factor and the constant
    // Newton right-hand side are the same as at initialization.
    const equalitiesOnly: boolean = equalities === m;
    const hasEdges: boolean = (data.edges?.length ?? 0) > 0;
    let status: number = 0;
    state.x.set(initial.subarray(0, n));
    state.z.set(initial.subarray(n));
    for (let row: number = equalities; row < m; row++)
      state.s[row] = -state.z[row]!;
    shiftQuadraticInterior(state.s, equalities);
    shiftQuadraticInterior(state.z, equalities);
    let iterations: number = 0;
    // Clarabel.rs b6aa042, core/solver.rs keeps residuals, both step buffers
    // and the recovery iterate live for the solve. Public calls own their
    // own destinations, and no matrix, residual or direction crosses solves.
    let reading: IAutoMovieMeasureQuadraticState.IResult =
      measureQuadraticIterate(data, state, residuals, readingA, applied, work.pair, work.rhs);
    let nextReading: IAutoMovieMeasureQuadraticState.IResult = readingB;
    let hasPrevious: boolean = false;
    let prior: IQuadraticProgress | undefined;
    let restored: IQuadraticProgress | undefined;
    let schurReady: boolean = false;
    let activeConstant: Float64Array = initial;
    const prepareSchur = (): IQuadraticStepSchur => {
      if (!schurReady) {
        prepareQuadraticStepSchur(
          data,
          state,
          activeConstant,
          hasEdges ? residuals.px : undefined,
          work,
          schurResult,
        );
        schurReady = true;
      }
      return schurResult;
    };

    while (status === 0) {
      status = readQuadraticInteriorConvergence(reading, false);
      if (status !== 0) break;
      // Clarabel (Goulart & Chen 2024) numerical-stall restoration guard: restore
      // the prior iterate (`status = 10`) when residuals worsen after near-machine
      // complementarity (`100 * Number.EPSILON` with gap < `1e-8`, dimensionless)
      // or jump by > 100× past `1e-7` (scaled residual norm) on a sub-unit ratio.
      if (
        prior !== undefined &&
        hasPrevious &&
        iterations > 1 &&
        (reading.dualResidual > prior.dualResidual ||
          reading.primalResidual > prior.primalResidual) &&
        ((reading.ratio < 100 * Number.EPSILON &&
          (prior.gap < 1e-8 || prior.relativeGap < 1e-8)) ||
          (reading.ratio < 1 &&
            ((reading.dualResidual > 1e-7 &&
              reading.dualResidual > 100 * prior.dualResidual) ||
              (reading.primalResidual > 1e-7 &&
                reading.primalResidual > 100 * prior.primalResidual))))
      ) {
        state.x.set(previous.x);
        state.s.set(previous.s);
        state.z.set(previous.z);
        dualTails.set(previousDualTails);
        state.tau = previous.tau;
        state.kappa = previous.kappa;
        restored = prior;
        status = 10;
        break;
      }
      // Clarabel default maximum interior-point iteration limit (`200`, dimensionless; returns `status = 7`).
      if (iterations === 200) {
        status = 7;
        break;
      }
      for (let row: number = equalities; row < m; row++)
        h[row] = state.s[row]! / state.z[row]!;
      iterations++;
      let solve: QuadraticFactorSolve | null = initialize;
      let constant: Float64Array | undefined;
      let affineVariable: Float64Array | undefined;
      if (equalitiesOnly) {
        constant = initial;
      } else if ("prepareIteration" in (factor ??= createQuadraticFactor(data))) {
        iterationFactor ??= (factor as IQuadraticFactor).prepareIteration();
        if (iterationFactor.refactor(h)) {
          solve = iterationFactor.solve;
          const rx: Float64Array = reading.rx;
          const rz: Float64Array = reading.rz;
          const stateS: Float64Array = state.s;
          const stepRhs: Float64Array = work.rhs;
          const stepOffset: Float64Array = work.offset;
          for (let column: number = 0; column < n; column++)
            stepRhs[column] = 1 * rx[column]!;
          for (let row: number = 0; row < equalities; row++)
            stepRhs[n + row] = stepOffset[row]! + -1 * rz[row]!;
          for (let row: number = equalities; row < m; row++) {
            const off: number = stateS[row]!;
            stepOffset[row] = off;
            stepRhs[n + row] = off + -1 * rz[row]!;
          }
          const paired = iterationFactor.solvePair(constantRhs, stepRhs);
          if (paired !== undefined) {
            constant = paired[0];
            affineVariable = paired[1];
          }
        } else {
          solve = null;
        }
      } else {
        solve = factor!.update(h);
        constant = solve === null ? undefined : solve(constantRhs);
      }
      if (solve === null || constant === undefined) {
        status = 9;
        break;
      }
      const mu: number =
        (reading.sz + state.tau * state.kappa) / (m - equalities + 1);
      schurReady = false;
      activeConstant = constant;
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
          undefined,
          affineVariable,
        );
      if (affine === undefined) {
        status = 9;
        break;
      }
      const affineLength: number = readQuadraticInteriorStepLength(
        state,
        affine,
        equalities,
      );
      const sigma: number = powBinary64(1 - affineLength, 3);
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
      // Clarabel fraction-to-boundary damping (`0.99`, dimensionless; Vandenberghe 2010)
      // and minimum progress step (`1e-4`, dimensionless; returns `status = 10` on stall).
      const length: number =
        0.99 * readQuadraticInteriorStepLength(state, combined, equalities);
      if (length <= 1e-4) {
        status = 10;
        break;
      }
      hasPrevious = true;
      previous.x.set(state.x);
      previous.s.set(state.s);
      previous.z.set(state.z);
      previous.tau = state.tau;
      previous.kappa = state.kappa;
      prior = reading;
      advanceQuadraticInterior(state.x, combined.x, length, applied);
      advanceQuadraticInterior(state.s, combined.s, length, applied);
      previousDualTails.set(dualTails);
      advanceQuadraticInterior(state.z, combined.z, length, applied, dualTails);
      applied[0] = state.tau;
      applied[1] = 0;
      addCompensatedProduct(applied, 0, length, combined.tau);
      state.tau = applied[0]! + applied[1]!;
      applied[0] = state.kappa;
      applied[1] = 0;
      addCompensatedProduct(applied, 0, length, combined.kappa);
      state.kappa = applied[0]! + applied[1]!;
      const measured: IAutoMovieMeasureQuadraticState.IResult =
        measureQuadraticIterate(data, state, residuals, nextReading, applied, work.pair, work.rhs, dualTails);
      nextReading = reading;
      reading = measured;
    }
    const progress: IQuadraticProgress = restored ?? reading;
    if (status === 7 || status === 9 || status === 10)
      status = readQuadraticInteriorConvergence(progress, true) || status;
    const infeasible: boolean =
      status === 2 || status === 3 || status === 5 || status === 6;
    const divisor: number = infeasible ? state.kappa : state.tau;
    const primal: number[] = new Array<number>(n);
    const dataD: Float64Array = data.d;
    for (let column: number = 0; column < n; column++)
      primal[column] = (state.x[column]! * dataD[column]!) / divisor;
    dualSums.fill(0);
    const dataE: Float64Array = data.e;
    const dataC: number = data.c;
    const originalRows: Int32Array = data.originalRows;
    const dataSigns: Float64Array = data.signs;
    for (let row: number = 0; row < m; row++) {
      addCompensatedProduct(
        dualSums,
        originalRows[row]!,
        (state.z[row]! * dataE[row]!) / divisor / dataC,
        dataSigns[row]!,
      );
      // Opposite bounds can map back to the same original multiplier.
      dualSums[2 * originalRows[row]! + 1] +=
        (dualTails[row]! * dataE[row]!) / divisor / dataC * dataSigns[row]!;
    }
    const dual: number[] = new Array<number>(originalCount);
    for (let at: number = 0; at < originalCount; at++)
      dual[at] = dualSums[2 * at]! + dualSums[2 * at + 1]!;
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
  } finally {
    iterationFactor?.release();
  }
}

interface IInteriorSolveBuffers {
  n: number;
  m: number;
  originalCount: number;
  slab: Float64Array;
  h: Float64Array;
  applied: Float64Array;
  constantRhs: Float64Array;
  residuals: IQuadraticResiduals;
  step: IQuadraticStepWorkspace;
  previous: IAutoMovieQuadraticState;
  dualTails: Float64Array;
  previousDualTails: Float64Array;
  dualSums: Float64Array;
  readingA: IAutoMovieMeasureQuadraticState.IResult;
  readingB: IAutoMovieMeasureQuadraticState.IResult;
  schur: IQuadraticStepSchur;
}

function createEmptyReading(
  rx: Float64Array,
  rz: Float64Array,
): IAutoMovieMeasureQuadraticState.IResult {
  return {
    rx,
    rz,
    rt: 0,
    qx: 0,
    bz: 0,
    sz: 0,
    xpx: 0,
    objective: 0,
    dualObjective: 0,
    primalResidual: 0,
    dualResidual: 0,
    primalInfeasibility: 0,
    dualInfeasibility: 0,
    gap: 0,
    relativeGap: 0,
    ratio: 0,
  };
}

function buildInteriorSolveBuffers(
  n: number,
  m: number,
  originalCount: number,
): IInteriorSolveBuffers {
  const required: number = 7 * n + 11 * m + 2 * originalCount + 6;
  const slab: Float64Array = new Float64Array(required);
  let cursor: number = 0;
  const take = (length: number): Float64Array => {
    const slice: Float64Array = slab.subarray(cursor, cursor + length);
    cursor += length;
    return slice;
  };
  const h: Float64Array = take(m);
  const applied: Float64Array = take(2);
  const constantRhs: Float64Array = take(n + m);
  const residuals: IQuadraticResiduals = {
    rx: take(n),
    rz: take(m),
    px: take(n),
  };
  const normalizedHessian: Float64Array = take(n);
  const step: IQuadraticStepWorkspace = {
    rhs: take(n + m),
    offset: take(m),
    pair: take(2),
    sum: take(2),
    normalizedHessian,
    direction: {
      x: take(n),
      s: take(m),
      z: take(m),
      tau: 0,
      kappa: 0,
    },
  };
  const previous: IAutoMovieQuadraticState = {
    x: take(n),
    s: take(m),
    z: take(m),
    tau: 0,
    kappa: 0,
  };
  const dualSums: Float64Array = take(2 * originalCount);
  return {
    n,
    m,
    originalCount,
    slab,
    h,
    applied,
    constantRhs,
    residuals,
    step,
    previous,
    dualTails: take(m),
    previousDualTails: take(m),
    dualSums,
    readingA: createEmptyReading(residuals.rx, residuals.rz),
    readingB: createEmptyReading(residuals.rx, residuals.rz),
    schur: { normalizedHessian, denominator: 0 },
  };
}

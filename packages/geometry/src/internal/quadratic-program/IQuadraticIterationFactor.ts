import type { QuadraticFactorSolve } from "./QuadraticFactorSolve";

/** One interior solve's rebuilt factor and two Newton destinations. */
export interface IQuadraticIterationFactor {
  refactor(h: Float64Array): boolean;
  solveConstant: QuadraticFactorSolve;
  solve: QuadraticFactorSolve;
  release(): void;
}

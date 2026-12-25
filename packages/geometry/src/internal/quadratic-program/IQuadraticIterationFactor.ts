import type { QuadraticFactorSolve } from "./QuadraticFactorSolve";

/** One interior solve's rebuilt factor and two Newton destinations. */
export interface IQuadraticIterationFactor {
  refactor(h: Float64Array): boolean;
  solveConstant: QuadraticFactorSolve;
  solve: QuadraticFactorSolve;
  /**
   * Solve two independent right-hand sides in a single forward/backward sweep
   * over the factor, then verify and refine each solution independently into
   * the pair `[constant, direction]`.
   */
  solvePair(
    firstRhs: Float64Array,
    secondRhs: Float64Array,
  ): readonly [Float64Array, Float64Array] | undefined;
  release(): void;
}

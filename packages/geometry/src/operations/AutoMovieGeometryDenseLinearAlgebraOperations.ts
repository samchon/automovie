/**
 * Shared dense linear algebra operations.
 *
 * @module
 */
export type { IIncrementalLdlAddResult } from "../internal/dense-linear-algebra/IIncrementalLdlAddResult";
export type { IIncrementalLdlFactor } from "../internal/dense-linear-algebra/IIncrementalLdlFactor";
export type { IIncrementalLdlOptions } from "../internal/dense-linear-algebra/IIncrementalLdlOptions";
export { prepareBasisGramFactor } from "../internal/dense-linear-algebra/prepareBasisGramFactor";
export { prepareDenseCholesky } from "../internal/dense-linear-algebra/prepareDenseCholesky";
export { prepareDenseSolver } from "../internal/dense-linear-algebra/prepareDenseSolver";
export { prepareIncrementalLdl } from "../internal/dense-linear-algebra/prepareIncrementalLdl";
export { solveDenseSystem } from "../internal/dense-linear-algebra/solveDenseSystem";
export { solveRidgeCrossBasisTransfer } from "../internal/dense-linear-algebra/solveRidgeCrossBasisTransfer";

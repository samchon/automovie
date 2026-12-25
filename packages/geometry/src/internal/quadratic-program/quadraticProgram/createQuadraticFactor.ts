import type { IQuadraticFactor } from "../IQuadraticFactor";
import { prepareKktFactor } from "../prepareKktFactor";
import type { QuadraticData } from "./QuadraticData";

/**
 * Factor `[diag(P), A'; A, -diag(H)]` by sparse LDLᵀ.
 *
 * H is zero on equality rows and `s / z` on inequalities. The symbolic ordering
 * is reused within a solve; only the diagonal changes. Davis's left-looking
 * elimination-tree LDL computes fill. Signed pivot stabilization affects
 * factors only; solves refine against the unregularized KKT with twofold sums.
 * Constants keep the Clarabel 0.11.1 defaults. Refinement proves no
 * convergence.
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the regularized
 * factorization and its refinement
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/qdldl/qdldl.rs}
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/kktsolvers/direct/quasidef/directldlkktsolver.rs}
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/settings.rs}
 */
export function createQuadraticFactor(data: QuadraticData): IQuadraticFactor {
  return prepareKktFactor(data)(data);
}

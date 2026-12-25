import type { IAutoMovieMeasureQuadraticState } from "../../../math/algebra/IAutoMovieMeasureQuadraticState";
import type { IAutoMovieQuadraticState } from "../../../math/algebra/IAutoMovieQuadraticState";
import type { IQuadraticStepSchur } from "./IQuadraticStepSchur";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import type { QuadraticData } from "./QuadraticData";
import { createQuadraticStepWorkspace } from "./createQuadraticStepWorkspace";
import { multiplyHessian } from "./multiplyHessian";
import { prepareQuadraticStepSchur } from "./prepareQuadraticStepSchur";
import { solveQuadraticStepWithSchur } from "./solveQuadraticStepWithSchur";

/**
 * Compute an affine or combined homogeneous Newton direction.
 *
 * Uses one factored KKT and its constant solution `K^-1 [-q; b]`. The scalar
 * Schur complement keeps `x'Px / tau`, so zero curvature needs no ridge.
 * Orthant rows have `H = s / z`; zero-cone rows have `H = 0`. The combined
 * right-hand side adds Mehrotra's correction with Clarabel's first-iteration
 * damping (Goulart and Chen 2024, sections 3.2-3.3).
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the step and the
 * damping of its first round
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/kktsystem.rs}
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/variables.rs}
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/cones/nonnegativecone.rs}
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/settings.rs}
 */
export function solveQuadraticStep(
  data: QuadraticData,
  state: IAutoMovieQuadraticState,
  reading: IAutoMovieMeasureQuadraticState.IResult,
  solve: (rhs: Float64Array) => Float64Array | undefined,
  constant: Float64Array,
  sigma: number,
  mu: number,
  damping: number,
  affine?: IAutoMovieQuadraticState,
): IAutoMovieQuadraticState | undefined {
  const work: IQuadraticStepWorkspace = createQuadraticStepWorkspace(data);
  return solveQuadraticStepWithSchur(
    data,
    state,
    reading,
    solve,
    constant,
    sigma,
    mu,
    damping,
    (): IQuadraticStepSchur =>
      prepareQuadraticStepSchur(
        data,
        state,
        constant,
        data.edges?.length ? multiplyHessian(data, state.x) : undefined,
        work,
      ),
    work,
    affine,
  );
}

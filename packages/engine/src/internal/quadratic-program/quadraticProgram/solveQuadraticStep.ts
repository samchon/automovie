import type { QuadraticData } from "./QuadraticData";
import type { IQuadraticStepWorkspace } from "./IQuadraticStepWorkspace";
import { createQuadraticStepWorkspace } from "./createQuadraticStepWorkspace";
import { solveQuadraticStepWithSchur } from "./solveQuadraticStepWithSchur";
import type { IQuadraticStepSchur } from "./IQuadraticStepSchur";
import { prepareQuadraticStepSchur } from "./prepareQuadraticStepSchur";
import { multiplyHessian } from "./multiplyHessian";
import {
  type IAutoMovieMeasureQuadraticState,
  type IAutoMovieQuadraticState,
} from "@automovie/interface";

/**
 * Compute an affine or combined homogeneous Newton direction using one
 * already factored sparse KKT and its constant RHS solution K^-1[-q;b]. The
 * scalar Schur complement retains x'Px/tau, so PSD/zero curvature needs no
 * epigraph or added objective ridge. Orthant centrality is s*z and H=s/z;
 * zero-cone rows have H=0 and a zero slack direction.
 *
 * Goulart and Chen (2024), sections 3.2-3.3, derive this condensed solve. The
 * combined RHS includes Mehrotra's affine product correction and uses the
 * first-iteration damping of the preceding Clarabel configuration. Twofold
 * sums retain cancellation in the scalar Schur equation and direction
 * reconstruction. Expanding P*(xi-ci)^2-P*ci^2 removes cancelling ci
 * squares.
 *
 * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/kktsystem.rs}
 * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/variables.rs}
 * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/core/cones/nonnegativecone.rs}
 * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/settings.rs}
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

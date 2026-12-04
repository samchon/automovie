import type { QuadraticData } from "./QuadraticData";
import { measureQuadraticIterate } from "./measureQuadraticIterate";
import { createQuadraticResiduals } from "./createQuadraticResiduals";
import {
  type IAutoMovieMeasureQuadraticState,
  type IAutoMovieQuadraticState,
} from "@automovie/interface";

/**
 * Measure homogeneous equations and original-coordinate termination
 * quantities. Residual signs are rx=-Px-A'z-q_tau and rz=Ax+s-b_tau. Costs
 * divide by tau and undo objective scaling; infeasibility quantities remain
 * homogeneous. Stable Euclidean norms retain the preceding solver's residual
 * definitions. Product/addition corrections remain through sparse residuals
 * and costs; the gap is formed before the two reported costs round to
 * individual numbers.
 *
 * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/residuals.rs}
 * @see {@link https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/info.rs}
 */
export function measureQuadraticState(
  data: QuadraticData,
  state: IAutoMovieQuadraticState,
): IAutoMovieMeasureQuadraticState.IResult {
  return measureQuadraticIterate(data, state, createQuadraticResiduals(data));
}

import type { IAutoMovieMeasureQuadraticState } from "../../../math/algebra/IAutoMovieMeasureQuadraticState";
import type { IAutoMovieQuadraticState } from "../../../math/algebra/IAutoMovieQuadraticState";
import type { QuadraticData } from "./QuadraticData";
import { createQuadraticResiduals } from "./createQuadraticResiduals";
import { measureQuadraticIterate } from "./measureQuadraticIterate";

/**
 * Measure homogeneous residuals and original-coordinate termination quantities.
 *
 * `rx = -Px - A'z - q tau` and `rz = Ax + s - b tau`. Costs divide by tau and
 * undo objective scaling. Infeasibility quantities stay homogeneous. Sparse
 * residuals and the gap retain the low parts through cancellation.
 *
 * @reference [Clarabel](https://github.com/oxfordcontrol/Clarabel.rs): the residuals
 * and the gap
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/residuals.rs}
 * @see {@link
 *   https://github.com/oxfordcontrol/Clarabel.rs/blob/25540f559592068d0c8a80e46ded1b21760212a1/src/solver/implementations/default/info.rs}
 */
export function measureQuadraticState(
  data: QuadraticData,
  state: IAutoMovieQuadraticState,
): IAutoMovieMeasureQuadraticState.IResult {
  return measureQuadraticIterate(data, state, createQuadraticResiduals(data));
}

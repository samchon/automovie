import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import type { physicalInertiaFactor } from "../../../physics/internal/physicalInertiaFactor";
import type { IAirborneConstantShape } from "./IAirborneConstantShape";
import type { IAirborneNativeHistory } from "./IAirborneNativeHistory";

/*
 * Borrow a fixed-shape history's physical operator only during its live,
 * completely covered epoch; ordinary sampled histories return undefined.
 */
export function constantAirborneFactor(
  history: IAutoMovieIntegrateAirborneRotation.IHistory & IAirborneNativeHistory,
  from: number,
  to: number,
): physicalInertiaFactor.IPrepared | undefined {
  const state: IAirborneConstantShape | undefined = history.constantState;
  if (
    state === undefined ||
    !state.active ||
    to <= from ||
    (state.span !== undefined && (from < state.span.from || to > state.span.to))
  )
    return undefined;
  return state.factor ?? undefined;
}

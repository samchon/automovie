import type { physicalInertiaFactor } from "../../../physics/internal/physicalInertiaFactor";
import type { IAirborneNativeHistory } from "./IAirborneNativeHistory";

/*
 * Borrow a fixed-shape history's physical operator only over its
 * completely covered seconds; ordinary sampled histories return undefined.
 */
export function constantAirborneFactor(
  history: IAirborneNativeHistory,
  start: number,
  end: number,
): physicalInertiaFactor.IPrepared | undefined {
  if (
    end <= start ||
    (history.span !== undefined &&
      (start < history.span.start || end > history.span.end))
  )
    return undefined;
  return history.constant;
}

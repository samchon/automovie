import type { IPreparedPhysicalInertiaFactor } from "../physical-inertia/IPreparedPhysicalInertiaFactor";
import type { IAirborneNativeHistory } from "./IAirborneNativeHistory";

/**
 * Borrow a fixed-shape history's physical operator only over its
 * completely covered seconds; ordinary sampled histories return undefined.
 */
export function constantAirborneFactor(
  history: IAirborneNativeHistory,
  start: number,
  end: number,
): IPreparedPhysicalInertiaFactor | undefined {
  const constant: IAirborneNativeHistory["constant"] = history.constant;
  if (
    constant?.producer !== history ||
    end <= start ||
    (history.span !== undefined &&
      (start < history.span.start || end > history.span.end))
  )
    return undefined;
  return constant;
}

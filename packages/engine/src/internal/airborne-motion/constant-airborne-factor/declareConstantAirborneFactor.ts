import type { IPreparedPhysicalInertiaFactor } from "../../physical-inertia/IPreparedPhysicalInertiaFactor";
import type { IAirborneNativeHistory } from "../IAirborneNativeHistory";
import type { IAirborneOwnedInstant } from "../IAirborneOwnedInstant";

/** Attach the fixed tensor and its covered seconds to their exact reader. */
export function declareConstantAirborneFactor(
  evaluate: (t: number) => IAirborneOwnedInstant,
  factor: IPreparedPhysicalInertiaFactor | null,
  span: IAirborneNativeHistory["span"],
): IAirborneNativeHistory {
  return Object.assign(evaluate, {
    native: true as const,
    constant:
      factor === null
        ? undefined
        : Object.freeze(Object.assign(factor, { producer: evaluate })),
    span: span === undefined ? undefined : Object.freeze({ ...span }),
  });
}

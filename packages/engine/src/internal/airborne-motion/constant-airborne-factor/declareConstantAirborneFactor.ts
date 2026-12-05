import type { IPreparedPhysicalInertiaFactor } from "../../physical-inertia/IPreparedPhysicalInertiaFactor";
import type { IAirborneNativeHistory } from "../IAirborneNativeHistory";

import type { IConstantFactor } from "./IConstantFactor";

/** Attach the fixed tensor and its covered seconds to their exact reader. */
export function declareConstantAirborneFactor(
  history: IAirborneNativeHistory,
  factor: IPreparedPhysicalInertiaFactor | null,
  span: IAirborneNativeHistory["span"],
): IAirborneNativeHistory {
  const constant: IConstantFactor | undefined =
    factor === null
      ? undefined
      : Object.freeze(Object.assign(factor, { producer: history }));
  return Object.defineProperties(history, {
    native: { value: true },
    constant: { value: constant },
    span: {
      value: span === undefined ? undefined : Object.freeze({ ...span }),
    },
  });
}

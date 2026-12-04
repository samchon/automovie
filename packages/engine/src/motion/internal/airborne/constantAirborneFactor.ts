import type { IAutoMovieIntegrateAirborneRotation } from "@automovie/interface";

import type { IPreparedPhysicalInertiaFactor } from "../../../internal/physical-inertia/IPreparedPhysicalInertiaFactor";
import type { IAirborneNativeHistory } from "../../../internal/airborne-motion/IAirborneNativeHistory";

/*
 * Borrow a fixed-shape history's physical operator only over its
 * completely covered seconds; ordinary sampled histories return undefined.
 */
export function constantAirborneFactor(
  history: IAirborneNativeHistory,
  start: number,
  end: number,
): IPreparedPhysicalInertiaFactor | undefined {
  const constant: IConstantFactor | undefined =
    Object.getOwnPropertyDescriptor(history, "constant")?.value;
  if (
    constant?.producer !== history ||
    end <= start ||
    (history.span !== undefined &&
      (start < history.span.start || end > history.span.end))
  )
    return undefined;
  return constant;
}

export namespace constantAirborneFactor {
  /* Attach the fixed tensor and its covered seconds to their exact reader. */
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
}

interface IConstantFactor extends IPreparedPhysicalInertiaFactor {
  readonly producer: IAutoMovieIntegrateAirborneRotation.IHistory;
}

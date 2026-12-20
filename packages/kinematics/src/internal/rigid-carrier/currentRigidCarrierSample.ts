import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import type { IRigidCarrierAdaptable } from "./IRigidCarrierAdaptable";
import type { IRigidCarrierAdapted } from "./IRigidCarrierAdapted";

export function currentRigidCarrierSample(
  prop: IAutoMovieMotionHumanProp & IRigidCarrierAdaptable,
): IRigidCarrierAdapted | undefined {
  const binding: IRigidCarrierAdapted | undefined = prop.adapted;
  return binding !== undefined &&
    Object.getOwnPropertyDescriptor(prop, "motion")?.value ===
      binding.motion &&
    Object.getOwnPropertyDescriptor(prop, "point")?.value === binding.point
    ? binding
    : undefined;
}

import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { currentRigidCarrierSample } from "./currentRigidCarrierSample";
import type { IRigidCarrierAdaptable } from "./IRigidCarrierAdaptable";
import type { IRigidCarrierHold } from "./IRigidCarrierHold";

export function rigidCarrierHolds(
  prop: IAutoMovieMotionHumanProp & IRigidCarrierAdaptable,
): readonly IRigidCarrierHold[] | undefined {
  return currentRigidCarrierSample(prop)?.holds;
}

import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import type { IRigidCarrierAdaptable } from "./IRigidCarrierAdaptable";
import type { IRigidCarrierHold } from "./IRigidCarrierHold";
import { currentRigidCarrierSample } from "./currentRigidCarrierSample";

export function rigidCarrierHolds(
  prop: IAutoMovieMotionHumanProp & IRigidCarrierAdaptable,
): readonly IRigidCarrierHold[] | undefined {
  return currentRigidCarrierSample(prop)?.holds;
}

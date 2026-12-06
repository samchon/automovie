import type { IAutoMovieMotionHumanProp, IAutoMovieMotionPlayback } from "@automovie/interface";

import { currentRigidCarrierSample } from "./currentRigidCarrierSample";
import type { IRigidCarrierAdaptable } from "./IRigidCarrierAdaptable";
import type { IRigidCarrierRead } from "./IRigidCarrierRead";

export function playbackRigidCarrier(
  prop: IAutoMovieMotionHumanProp & IRigidCarrierAdaptable,
): IAutoMovieMotionPlayback<IRigidCarrierRead> | undefined {
  return currentRigidCarrierSample(prop)?.playback;
}

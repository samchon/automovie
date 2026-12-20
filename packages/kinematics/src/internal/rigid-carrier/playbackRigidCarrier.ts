import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPlayback,
} from "@automovie/interface";

import type { IRigidCarrierAdaptable } from "./IRigidCarrierAdaptable";
import type { IRigidCarrierRead } from "./IRigidCarrierRead";
import { currentRigidCarrierSample } from "./currentRigidCarrierSample";

export function playbackRigidCarrier(
  prop: IAutoMovieMotionHumanProp & IRigidCarrierAdaptable,
): IAutoMovieMotionPlayback<IRigidCarrierRead> | undefined {
  return currentRigidCarrierSample(prop)?.playback;
}

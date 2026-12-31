import type { IClipFrame } from "./IClipFrame";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import type { ILaidEnd } from "./ILaidEnd";

/** The samples of a recording with everything that is played through them. */
export interface ILaidClip {
  readonly frames: readonly IClipFrame[];
  readonly poses: readonly IClipPose[];
  readonly rates: readonly IClipPoseRate[];
  readonly ends: readonly ILaidEnd[];
}

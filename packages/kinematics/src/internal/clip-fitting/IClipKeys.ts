import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";

/** The keys of a fit and how true they are. */
export interface IClipKeys {
  /** Numbers of the samples that are keys, rising. */
  readonly kept: readonly number[];

  /** The rig at each sample. */
  readonly poses: readonly IClipPose[];

  /** Its rates at each sample. */
  readonly rates: readonly IClipPoseRate[];

  /** Greatest distance of a joint or a site at a sample, metres. */
  readonly distance: number;

  /** Greatest turn of a link at a sample, degrees. */
  readonly angle: number;
}

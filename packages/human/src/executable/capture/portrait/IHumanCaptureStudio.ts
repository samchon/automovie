import type * as THREE from "three";

import type { IHumanCaptureFraming } from "../IHumanCaptureFraming";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import type { IHumanCaptureSurveyed } from "../IHumanCaptureSurveyed";

/** One fixed comparison stage, measured in world metres. */
export interface IHumanCaptureStudio {
  /** The sphere that the lamps illuminate. */
  readonly centre: THREE.Vector3;
  readonly radius: number;

  /** Native rate of the motion samples in the shot list. */
  readonly fps: number;
  shots(pose: IHumanCaptureSurveyed["pose"]): readonly IHumanCaptureShot[];
  read(region: IHumanCaptureShot["region"]): IHumanCaptureFraming;
}

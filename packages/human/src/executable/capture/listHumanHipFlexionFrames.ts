import type { IAutoMovieJointPose } from "@automovie/interface";

import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
import { captureJointPose } from "./captureJointPose";

/**
 * Reproduce the bilateral fitting poses without changing rest abduction,
 * twist, or the pelvis frame. Omitted distal joints keep their bind pose.
 */
export function listHumanHipFlexionFrames(): IHumanCaptureBodyFrame[] {
  function flex(hip: number, knee: number, ankle?: number, toes?: number): IAutoMovieJointPose[] {
    const joints: IAutoMovieJointPose[] = [];
    for (const side of ["left", "right"] as const) {
      joints.push(captureJointPose(`${side}UpperLeg`, hip));
      joints.push(captureJointPose(`${side}LowerLeg`, knee));
      if (ankle !== undefined) joints.push(captureJointPose(`${side}Foot`, ankle));
      if (toes !== undefined) joints.push(captureJointPose(`${side}Toes`, toes));
    }
    return joints;
  }
  return [
    { name: "neutral", joints: [] },
    { name: "hip-flexion-25", joints: flex(25, 55, -5, 15) },
    { name: "hip-flexion-90", joints: flex(90, 90) },
    { name: "hip-flexion-95", joints: flex(95, 120, 20) },
  ].map((entry, entryIndex) => ({
    entry, entryIndex, view: HUMAN_CAPTURE_BODY_VIEWS[0]!, region: null,
  }));
}

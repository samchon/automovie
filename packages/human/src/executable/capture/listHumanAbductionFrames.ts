import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import type { IHumanCaptureBodyFrame } from "./IHumanCaptureBodyFrame";
import { captureJointPose } from "./captureJointPose";

/** Preserve the bind pose before sweeping the humerus in clinical degrees. */
export function listHumanAbductionFrames(): IHumanCaptureBodyFrame[] {
  return [null, 10, 15, 45, 90, 135].map(
    (angle: number | null, entryIndex: number): IHumanCaptureBodyFrame => ({
      entryIndex,
      entry: angle === null
        ? { name: "neutral", joints: [] }
        : {
            name: `right-arm-abduction-${angle}`,
            joints: [captureJointPose("rightUpperArm", 0, angle, 0)],
          },
      view: HUMAN_CAPTURE_BODY_VIEWS[0]!,
      region: null,
    }),
  );
}

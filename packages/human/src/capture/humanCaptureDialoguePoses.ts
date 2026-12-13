import { captureJointPose } from "./captureJointPose";
import { HUMAN_CAPTURE_GIRDLE_ELEVATION } from "./HUMAN_CAPTURE_GIRDLE_ELEVATION";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import type { prepareHumanCaptureLimit } from "./prepareHumanCaptureLimit";

/**
 * Stage the body poses that also carry a facial action or a spoken line.
 * Each survey supplies its own rig's prepared clinical endpoint reader. The
 * overhead arm reaches the clinical abduction endpoint with the girdle's
 * share inside it, not on top of it.
 */
export function humanCaptureDialoguePoses(
  limit: ReturnType<typeof prepareHumanCaptureLimit>,
): Record<"overhead" | "tilt" | "squat", IHumanCapturePoseEntry> {
  return {
    overhead: {
      name: "arm-overhead-abduction",
      joints: [
        captureJointPose("rightShoulder", 0, HUMAN_CAPTURE_GIRDLE_ELEVATION, 0),
        captureJointPose(
          "rightUpperArm",
          0,
          limit("rightUpperArm", "abduction", "max") -
            HUMAN_CAPTURE_GIRDLE_ELEVATION,
          0,
        ),
      ],
    },
    tilt: {
      name: "neck-side-bend",
      joints: [
        captureJointPose("neck", 0, 30, 0),
        captureJointPose("head", 0, 15, 0),
      ],
    },
    squat: {
      name: "deep-squat",
      joints: [
        captureJointPose("spine", 20),
        captureJointPose("chest", 10),
        captureJointPose("leftUpperLeg", 125, 20, 15),
        captureJointPose("rightUpperLeg", 125, 20, 15),
        captureJointPose(
          "leftLowerLeg",
          limit("leftLowerLeg", "flexion", "max"),
        ),
        captureJointPose(
          "rightLowerLeg",
          limit("rightLowerLeg", "flexion", "max"),
        ),
        captureJointPose("leftFoot", 30, 0, 0),
        captureJointPose("rightFoot", 30, 0, 0),
        captureJointPose("leftUpperArm", 80, 10, 0),
        captureJointPose("rightUpperArm", 80, 10, 0),
      ],
    },
  };
}

import type { IAutoMovieJointPose } from "@automovie/interface";

import { captureJointPose } from "./captureJointPose";
import type { prepareHumanCaptureLimit } from "./prepareHumanCaptureLimit";

/**
 * Flex both cervical joints to their clinical endpoints. The combined
 * expression and contact matrices share this pose and its joint order.
 *
 * @param limit The endpoint reader for the captured skeleton.
 * @returns Neck and head flexion in degrees.
 */
export function humanCaptureChinToChest(
  limit: ReturnType<typeof prepareHumanCaptureLimit>,
): IAutoMovieJointPose[] {
  return [
    captureJointPose("neck", limit("neck", "flexion", "max")),
    captureJointPose("head", limit("head", "flexion", "max")),
  ];
}

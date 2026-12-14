import { HUMAN_MOTION_ABORT } from "./HUMAN_MOTION_ABORT";
import type { HumanMotionAbort } from "./HumanMotionAbort";

/** Recognize only a signal emitted by a human motion preparation. */
export function isHumanMotionAbort(value: unknown): value is HumanMotionAbort {
  return (
    typeof value === "object" && value !== null && HUMAN_MOTION_ABORT in value
  );
}

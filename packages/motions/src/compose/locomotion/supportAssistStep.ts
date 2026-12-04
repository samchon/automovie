import { getUpPoses } from "../../internal/floor-support/recovery/getUpPoses";
import { SUPPORT_ASSIST_CONTACTS } from "./SUPPORT_ASSIST_CONTACTS";

/*
 * Seconds per key, one equal part of the measured young adult floor rise.
 * Returns: A stance's share in seconds.
 */
export function supportAssistStep(): number {
  return getUpPoses.SECONDS / (SUPPORT_ASSIST_CONTACTS.length + 1);
}

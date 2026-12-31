import type { ICaptureRecordFields } from "./ICaptureRecordFields";
import { hasCaptureRecordFields } from "./hasCaptureRecordFields";

/**
 * Read an object without treating an array or primitive as an envelope.
 */
export function readCaptureRecordFields(value: unknown): ICaptureRecordFields | null {
  return hasCaptureRecordFields(value) ? value : null;
}

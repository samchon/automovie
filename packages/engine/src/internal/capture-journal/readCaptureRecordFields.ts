import type { ICaptureRecordFields as IFields } from "./ICaptureRecordFields";
import { hasCaptureRecordFields as isObject } from "./hasCaptureRecordFields";

/**
 * Read an object without treating an array or primitive as an envelope.
 */
export function readCaptureRecordFields(value: unknown): IFields | null {
  return isObject(value) ? value : null;
}

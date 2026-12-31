import type { ICaptureRecordFields } from "./ICaptureRecordFields";
import type { IStoredCaptureRecord } from "./IStoredCaptureRecord";

/**
 * Read the state of a stored record, or null where it states none.
 */
export function readStoredCaptureRecord(
  fields: ICaptureRecordFields | null,
): IStoredCaptureRecord | null {
  const state: unknown = fields?.state;
  return fields !== null && (state === "running" || state === "complete")
    ? { state, fields }
    : null;
}

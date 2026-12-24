import type { ICaptureRecordFields as IFields } from "./ICaptureRecordFields";
import type { IStoredCaptureRecord as IRecord } from "./IStoredCaptureRecord";

/**
 * Read the state of a stored record, or null where it states none.
 */
export function readStoredCaptureRecord(
  fields: IFields | null,
): IRecord | null {
  const state: unknown = fields?.state;
  return fields !== null && (state === "running" || state === "complete")
    ? { state, fields }
    : null;
}

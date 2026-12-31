import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";

/**
 * Check the native numeric or exact textual value of a witness measure.
 */
export function isMeasurement(value: unknown): boolean {
  const fields: ICaptureRecordFields | null = readCaptureRecordFields(value);
  return (
    fields !== null &&
    typeof fields.name === "string" &&
    typeof fields.unit === "string" &&
    (typeof fields.value === "string" || typeof fields.value === "number") &&
    (fields.limit === undefined ||
      typeof fields.limit === "string" ||
      typeof fields.limit === "number")
  );
}

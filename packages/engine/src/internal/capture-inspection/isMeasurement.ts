import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";

/**
 * Check the native numeric or exact textual value of a witness measure.
 */
export function isMeasurement(value: unknown): boolean {
  const fields: IFields | null = fieldsOf(value);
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

import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";

/**
 * Check a witness point in world metres.
 */
export function isPoint(value: unknown): boolean {
  const fields: IFields | null = fieldsOf(value);
  return (
    fields !== null &&
    typeof fields.x === "number" &&
    typeof fields.y === "number" &&
    typeof fields.z === "number"
  );
}

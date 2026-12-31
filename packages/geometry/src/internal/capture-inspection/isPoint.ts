import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";

/**
 * Check a witness point in world metres.
 */
export function isPoint(value: unknown): boolean {
  const fields: ICaptureRecordFields | null = readCaptureRecordFields(value);
  return (
    fields !== null &&
    typeof fields.x === "number" &&
    typeof fields.y === "number" &&
    typeof fields.z === "number"
  );
}

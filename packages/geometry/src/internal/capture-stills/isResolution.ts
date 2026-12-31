import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { isStrings } from "../capture-journal/isStrings";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";

/**
 * Read the fields retained for one resolved inspection pattern.
 */
export function isResolution(value: unknown): boolean {
  const fields: ICaptureRecordFields | null = readCaptureRecordFields(value);
  return (
    fields !== null &&
    (fields.role === "parts" ||
      fields.role === "hide" ||
      fields.role === "label" ||
      fields.role === "color" ||
      fields.role === "focus") &&
    typeof fields.pattern === "string" &&
    isStrings(fields.paths) &&
    isCount(fields.count)
  );
}

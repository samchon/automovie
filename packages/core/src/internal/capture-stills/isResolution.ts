import type { ICaptureRecordFields as IFields } from "../capture-journal/ICaptureRecordFields";
import { isCount } from "../capture-journal/isCount";
import { isStrings } from "../capture-journal/isStrings";
import { readCaptureRecordFields as fieldsOf } from "../capture-journal/readCaptureRecordFields";

/**
 * Read the fields retained for one resolved inspection pattern.
 */
export function isResolution(value: unknown): boolean {
  const fields: IFields | null = fieldsOf(value);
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

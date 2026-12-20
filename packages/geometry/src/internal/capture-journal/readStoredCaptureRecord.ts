import type { ICaptureRecordFields as IFields } from "./ICaptureRecordFields";
import type { IStoredCaptureRecord as IRecord } from "./IStoredCaptureRecord";

/**
 * Read the tagged envelope and reject contradictory old and new spellings.
 */
export function readStoredCaptureRecord(
  fields: IFields | null,
): IRecord | null {
  if (fields === null) return null;
  const type: unknown = fields.type === undefined ? fields.state : fields.type;
  return (type === "running" || type === "complete") &&
    (fields.state === undefined || fields.state === type)
    ? { type, fields }
    : null;
}

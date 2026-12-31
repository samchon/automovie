import type { IStoredCaptureRecord } from "./IStoredCaptureRecord";
import { isCaptureFileName } from "./isCaptureFileName";
import { readCaptureRecordFields } from "./readCaptureRecordFields";
import { readStoredCaptureRecord } from "./readStoredCaptureRecord";

/** Read safe local names from a running or complete ownership journal. */
export function readOwnedCaptureFiles(
  value: unknown,
): readonly string[] | null {
  const record: IStoredCaptureRecord | null = readStoredCaptureRecord(readCaptureRecordFields(value));
  const files: unknown = record?.fields.files;
  return Array.isArray(files) && files.every(isCaptureFileName) ? files : null;
}

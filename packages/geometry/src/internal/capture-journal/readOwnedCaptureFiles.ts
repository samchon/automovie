import type { IStoredCaptureRecord as IRecord } from "./IStoredCaptureRecord";
import { isCaptureFileName as isFileName } from "./isCaptureFileName";
import { readCaptureRecordFields as fieldsOf } from "./readCaptureRecordFields";
import { readStoredCaptureRecord as readRecord } from "./readStoredCaptureRecord";

/** Read safe local names from a running or complete ownership journal. */
export function readOwnedCaptureFiles(
  value: unknown,
): readonly string[] | null {
  const record: IRecord | null = readRecord(fieldsOf(value));
  const files: unknown = record?.fields.files;
  return Array.isArray(files) && files.every(isFileName) ? files : null;
}

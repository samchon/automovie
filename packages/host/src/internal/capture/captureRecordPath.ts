import * as path from "node:path";

/**
 * The record file a capture folder holds: `record.json` in the folder, or in
 * `rounds/<round>` for a named round.
 */
export function captureRecordPath(
  folder: string,
  round: string | null,
): string {
  return path.join(
    folder,
    ...(round === null ? [] : ["rounds", round]),
    "record.json",
  );
}

import * as path from "node:path";

/**
 * Refuse a capture whose record would not be the file a check declares, so a
 * check never reads a record another capture wrote.
 */
export function assertDeclaredCaptureRecord(
  declared: string,
  file: string,
): void {
  if (path.relative(declared, file) !== "")
    throw new Error(
      `The configured capture would write ${file}. The check declares ${declared}.`,
    );
}

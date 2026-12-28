import * as fs from "node:fs";
import * as path from "node:path";

import { INSTRUCTION_RECORD } from "./INSTRUCTION_RECORD";

/**
 * Read which instructions the last installation wrote.
 *
 * @param directory The installation directory.
 * @returns The stored text and its digests, empty for a new installation.
 * @throws If the record is not one an installation wrote.
 */
export function readInstructionRecord(
  directory: string,
): { source: string; digests: ReadonlyMap<string, string> } {
  const file: string = path.join(directory, INSTRUCTION_RECORD);
  if (!fs.existsSync(file)) return { source: "", digests: new Map() };
  let source = "";
  let record: unknown;
  try {
    source = fs.readFileSync(file, "utf8");
    record = JSON.parse(source);
  } catch {
    record = null;
  }
  const entries: [string, unknown][] =
    typeof record === "object" && record !== null && !Array.isArray(record)
      ? Object.entries(record)
      : [["", null]];
  const digests = new Map(
    entries.map(([relative, digest]): [string, string] => {
      if (typeof digest !== "string" || !/^[0-9a-f]{64}$/u.test(digest))
        throw new Error(
          `${file} is not a record AutoMovie wrote. Restore it from your repository, or delete it to keep every instruction file as it is.`,
        );
      return [relative, digest];
    }),
  );
  return { source, digests };
}

import * as fs from "node:fs";
import * as path from "node:path";

import type { IInstructionInstallation } from "./IInstructionInstallation";
import { INSTRUCTION_RECORD } from "./INSTRUCTION_RECORD";
import { digestInstruction } from "./digestInstruction";
import { readInstructionRecord } from "./readInstructionRecord";

/**
 * Bring an installation's instructions to this version without losing a text
 * its owner wrote.
 *
 * A file changes hands only while it still holds the text the last
 * installation recorded, as a package manager treats configuration files. Such
 * a file takes this version's text, or goes when this version no longer ships
 * it. A shipped file with any other text stays and is reported. A file no
 * installation recorded, such as a skill the owner added, is never touched.
 *
 * Removal runs before writing, so a page renamed only in letter case is written
 * anew on a case-insensitive file system instead of removed under its old name.
 *
 * @param directory The installation directory.
 * @param files This version's instructions by path, with forward slashes. None
 *   for a workspace production, which then stays as it is.
 * @returns The paths by what happened to them.
 */
export function installInstructions(
  directory: string,
  files: Readonly<Record<string, string>>,
): IInstructionInstallation {
  const result: IInstructionInstallation = {
    written: [],
    changed: [],
    retired: [],
    removed: [],
  };
  if (Object.keys(files).length === 0) return result;
  const recorded: ReadonlyMap<string, string> =
    readInstructionRecord(directory);
  function digestOf(file: string): string {
    return digestInstruction(fs.readFileSync(file, "utf8"));
  }

  for (const relative of listFiles(directory, ".agents")) {
    const digest: string | undefined = recorded.get(relative);
    if (digest === undefined || Object.hasOwn(files, relative)) continue;
    const file: string = path.join(directory, relative);
    if (digestOf(file) !== digest) {
      result.retired.push(relative);
      continue;
    }
    fs.rmSync(file);
    removeEmptyFolders(directory, path.dirname(file));
    result.removed.push(relative);
  }

  const record: Record<string, string> = {};
  for (const [relative, text] of Object.entries(files)) {
    const file: string = path.join(directory, relative);
    record[relative] = digestInstruction(text);
    if (
      fs.existsSync(file) &&
      ![recorded.get(relative), record[relative]].includes(digestOf(file))
    ) {
      result.changed.push(relative);
      continue;
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text, "utf8");
    result.written.push(relative);
  }
  const target: string = path.join(directory, INSTRUCTION_RECORD);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  return result;
}

/** The regular files below a folder, relative to the installation. */
function listFiles(directory: string, folder: string): string[] {
  const root: string = path.join(directory, folder);
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root, { withFileTypes: true })
    .flatMap((entry: fs.Dirent): string[] => {
      const relative: string = `${folder}/${entry.name}`;
      if (entry.isDirectory()) return listFiles(directory, relative);
      return entry.isFile() ? [relative] : [];
    });
}

/** Remove a folder and its parents while they are empty, below the installation. */
function removeEmptyFolders(directory: string, folder: string): void {
  for (
    let current: string = folder;
    current !== directory && fs.readdirSync(current).length === 0;
    current = path.dirname(current)
  )
    fs.rmdirSync(current);
}

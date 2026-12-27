import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import { hashText } from "../file/hashText";
import { readBundleInputs } from "./readBundleInputs";
import { readFileState } from "./readFileState";

/**
 * Take the script that an earlier process bundled from the same files, or bundle it and keep it.
 *
 * The script stands with the state of every file that it was made from and with the names in their folders,
 * since a new file may take the place of one that was found before. It is taken only while all of that is as it
 * was. The files take less time to look at than to bundle.
 *
 * @param file Holds the script and what it was made from. It takes its name only when it is whole.
 * @param fresh Whether what is kept may not answer.
 * @param build Bundles the script and tells the full paths of its files.
 */
export async function keepBundledScript(
  file: string,
  fresh: boolean,
  build: (tell: (files: readonly string[]) => void) => Promise<string>,
): Promise<string> {
  const kept: IKept | null = fresh ? null : read(file);
  if (kept !== null) return kept.script;
  const started: number = Date.now();
  const files: Set<string> = new Set();
  const script: string = await build((all) =>
    all.forEach((one) => files.add(one)),
  );
  const states: Record<string, string | null> | null = readBundleInputs(
    [...files],
    started,
  );
  if (states === null) return script;
  const folders: Record<string, string> = Object.fromEntries(
    [...new Set(Array.from(files, (one) => path.dirname(one)))].map(
      (folder) => [folder, listNames(folder)],
    ),
  );
  try {
    write(file, { script, states, folders });
  } catch {
    // Where another process holds the file, or none can be written, the script belongs to its run alone.
  }
  return script;
}

/** What is written down of a script. */
interface IKept {
  readonly script: string;

  /** The state of each file, by its path. */
  readonly states: Readonly<Record<string, string | null>>;

  /** A digest of the names in each folder, by its path. */
  readonly folders: Readonly<Record<string, string>>;
}

/** What is kept, when it is whole and all that it was made from stands as it did. */
function read(file: string): IKept | null {
  let kept: IKept;
  try {
    kept = JSON.parse(fs.readFileSync(file, "utf8")) as IKept;
  } catch {
    return null;
  }
  return Object.entries(kept.states).every(([one, state]) => readFileState(one) === state) &&
    Object.entries(kept.folders).every(([folder, names]) => listNames(folder) === names)
    ? kept
    : null;
}

function write(file: string, kept: IKept): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const staged: string = `${file}.${randomUUID()}`;
  try {
    fs.writeFileSync(staged, JSON.stringify(kept), { flag: "wx" });
    fs.renameSync(staged, file);
  } finally {
    fs.rmSync(staged, { force: true });
  }
}

function listNames(folder: string): string {
  return fs.existsSync(folder)
    ? hashText(
        fs.readdirSync(folder).sort((a, b) => (a < b ? -1 : 1)).join("\0"),
      )
    : "";
}

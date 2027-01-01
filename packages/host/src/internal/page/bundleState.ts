import * as fs from "node:fs";
import * as path from "node:path";

import { hashText } from "../file/hashText";
import type { IBundleState } from "./IBundleState";
import type { IKeptBundleRecord } from "./IKeptBundleRecord";
import { readBundleInputs } from "./readBundleInputs";
import { readFileState } from "./readFileState";

/** Read the state of every file that a bundle was made from, or null when one is unsettled. */
function readBundleState(
  files: readonly string[],
  started: number,
  fresh: readonly string[] = [],
): IBundleState | null {
  const states: Record<string, string | null> | null = readBundleInputs(
    files,
    started,
  );
  if (states === null) return null;
  for (const file of fresh) {
    const state: string | null | undefined = readFileState(file);
    if (state === undefined) return null;
    states[file] = state;
  }
  return { states, folders: readBundleFolders([...files, ...fresh]) };
}

/** The digest of the names in every folder that the inputs lie in, and in their linked targets. */
function readBundleFolders(
  files: readonly string[],
): Record<string, string> {
  const folders: Set<string> = new Set();
  for (const file of files) {
    const folder: string = path.dirname(file);
    folders.add(folder);
    try {
      folders.add(fs.realpathSync(folder));
    } catch {
      // A folder that is absent keeps its lexical spelling.
    }
    try {
      folders.add(path.dirname(fs.realpathSync(file)));
    } catch {
      // A file that is absent has no resolved target.
    }
  }
  return Object.fromEntries(
    [...folders]
      .sort((left: string, right: string): number =>
        left < right ? -1 : left > right ? 1 : 0,
      )
      .map((folder: string): [string, string] => [
        folder,
        listNames(folder),
      ]),
  );
}

/** The names in a folder, hashed in code-unit order. */
function listNames(folder: string): string {
  return fs.existsSync(folder)
    ? hashText(
        fs
          .readdirSync(folder)
          .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0))
          .join("\0"),
      )
    : "";
}

/** Whether a value is a plain record with string keys and values of the allowed types. */
function isRecord(
  value: unknown,
  accepts: (entry: unknown) => boolean,
): value is Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const entries: [string, unknown][] = Object.entries(value);
  return (
    entries.length > 0 &&
    entries.every(([key, entry]: [string, unknown]): boolean =>
      key !== "" && accepts(entry),
    )
  );
}

/** Whether the recorded states and folders still describe the filesystem. */
function verifyBundleState(state: IBundleState): boolean {
  if (
    !isRecord(
      state.states,
      (entry: unknown): boolean =>
        entry === null || typeof entry === "string",
    ) ||
    !isRecord(
      state.folders,
      (entry: unknown): boolean => typeof entry === "string",
    )
  )
    return false;
  for (const [file, recorded] of Object.entries(state.states))
    if (readFileState(file) !== recorded) return false;
  for (const [folder, names] of Object.entries(state.folders))
    if (listNames(folder) !== names) return false;
  return true;
}

/** The seal that binds a record's script, identity, states and folders. */
function bundleSeal(
  owner: string,
  script: string,
  identity: string,
  states: Readonly<Record<string, string | null>>,
  folders: Readonly<Record<string, string>>,
): string {
  return hashText(JSON.stringify([path.resolve(owner), script, identity, states, folders]));
}

/** Whether a parsed value has the complete shape and seal of a kept record. */
function validBundleRecord(owner: string, value: unknown): value is IKeptBundleRecord {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    return false;
  const record = value as Partial<IKeptBundleRecord>;
  return (
    record.version === 1 &&
    typeof record.script === "string" &&
    record.script.length > 0 &&
    typeof record.identity === "string" &&
    record.identity === hashText(record.script) &&
    isRecord(
      record.states,
      (entry: unknown): boolean =>
        entry === null || typeof entry === "string",
    ) &&
    isRecord(
      record.folders,
      (entry: unknown): boolean => typeof entry === "string",
    ) &&
    typeof record.seal === "string" &&
    record.seal ===
      bundleSeal(
        owner,
        record.script,
        record.identity,
        record.states as Readonly<Record<string, string | null>>,
        record.folders as Readonly<Record<string, string>>,
      )
  );
}

/** Read and validate an owner-bound bundle snapshot. */
export const bundleState = {
  readBundleState,
  readBundleFolders,
  verifyBundleState,
  bundleSeal,
  validBundleRecord,
};

import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import { hashText } from "../file/hashText";
import type { IKeptBundleRecord } from "./bundleState";
import {
  bundleSeal,
  readBundleFolders,
  readBundleState,
  validBundleRecord,
  verifyBundleState,
} from "./bundleState";
import { readBundleInputs } from "./readBundleInputs";

/** The verified program that a build or a kept record gave. */
export interface IKeptBundle {
  readonly script: string;
  readonly identity: string;
  /** The full paths of the files that the record was made from. */
  readonly files: readonly string[];
  /** Whether the recorded inputs can still be verified for this program. */
  verify(): boolean;
}

/**
 * Take the script that an earlier process bundled from the same files, or bundle it and keep it.
 *
 * The record binds the script, its identity, the content state of every file and the names in
 * their folders with a seal. It is taken only while all of that is intact and current. The files
 * take less time to look at than to bundle.
 *
 * @param file Holds the script and what it was made from. It takes its name only when it is whole.
 * @param fresh Whether what is kept may not answer.
 * @param build Bundles the script and tells the full paths of its files.
 * @param report Receives a line when a damaged record is refused.
 */
export async function keepBundledScript(
  file: string,
  fresh: boolean,
  build: (tell: (files: readonly string[]) => void) => Promise<string>,
  report: (line: string) => void = reportDamaged,
): Promise<string> {
  return (await keepBundledRecord(file, fresh, build, report)).script;
}

/** Take a verified bundle record, or build and store one when none is current. */
export async function keepBundledRecord(
  file: string,
  fresh: boolean,
  build: (tell: (files: readonly string[]) => void) => Promise<string>,
  report: (line: string) => void = reportDamaged,
): Promise<IKeptBundle> {
  const kept: IKeptBundleRecord | null = fresh ? null : read(file, report);
  if (kept !== null)
    return {
      script: kept.script,
      identity: kept.identity,
      files: Object.keys(kept.states),
      verify: (): boolean => verifyBundleState(kept),
    };
  const started: number = Date.now();
  const files: Set<string> = new Set();
  const script: string = await build((all) =>
    all.forEach((one) => files.add(one)),
  );
  const state = readBundleState([...files], started);
  if (state === null) {
    const relaxed: Record<string, string | null> | null = readBundleInputs(
      [...files],
      Infinity,
    );
    const current =
      relaxed === null
        ? null
        : { states: relaxed, folders: readBundleFolders([...files]) };
    return {
      script,
      identity: hashText(script),
      files: [...files],
      verify: (): boolean =>
        current !== null && verifyBundleState(current),
    };
  }
  const identity: string = hashText(script);
  const record: IKeptBundleRecord = {
    version: 1,
    script,
    identity,
    states: state.states,
    folders: state.folders,
    seal: bundleSeal(script, identity, state.states, state.folders),
  };
  try {
    write(file, record);
  } catch {
    // Where another process holds the file, or none can be written, the script belongs to its run alone.
  }
  return {
    script,
    identity,
    files: [...files],
    verify: (): boolean => verifyBundleState(record),
  };
}

/** What is kept, when it is whole and all that it was made from stands as it did. */
function read(
  file: string,
  report: (line: string) => void,
): IKeptBundleRecord | null {
  let value: unknown;
  try {
    value = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    report(`The kept bundle at ${file} is damaged and is built again.`);
    return null;
  }
  if (!validBundleRecord(value)) {
    report(`The kept bundle at ${file} is damaged and is built again.`);
    return null;
  }
  if (verifyBundleState(value)) return value;
  // An earlier verified bundle whose sources were edited and restored again.
  const prefix: string = `${path.basename(file)}.`;
  let names: string[];
  try {
    names = fs.readdirSync(path.dirname(file)).sort();
  } catch {
    return null;
  }
  for (const name of names) {
    if (!name.startsWith(prefix) || !name.endsWith(".json")) continue;
    let prior: unknown;
    try {
      prior = JSON.parse(fs.readFileSync(path.join(path.dirname(file), name), "utf8"));
    } catch {
      continue;
    }
    if (validBundleRecord(prior) && verifyBundleState(prior)) return prior;
  }
  return null;
}

function write(file: string, kept: IKeptBundleRecord): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  writeRecord(`${file}.${kept.identity}.json`, kept);
  writeRecord(file, kept);
  prune(file);
}

/** Keep a bounded number of verified earlier bundles so restored sources stay cheap. */
function prune(file: string): void {
  try {
    const folder: string = path.dirname(file);
    const prefix: string = `${path.basename(file)}.`;
    const variants: string[] = fs
      .readdirSync(folder)
      .filter((name: string): boolean => name.startsWith(prefix) && name.endsWith(".json"))
      .map((name: string): string => path.join(folder, name))
      .sort((left: string, right: string): number =>
        fs.statSync(right).mtimeMs - fs.statSync(left).mtimeMs,
      );
    for (const stale of variants.slice(16)) fs.rmSync(stale, { force: true });
  } catch {
    // A cache folder that cannot be pruned still holds the current record.
  }
}

function writeRecord(file: string, kept: IKeptBundleRecord): void {
  const staged: string = `${file}.${randomUUID()}`;
  try {
    fs.writeFileSync(staged, JSON.stringify(kept), { flag: "wx" });
    fs.renameSync(staged, file);
  } finally {
    fs.rmSync(staged, { force: true });
  }
}

function reportDamaged(line: string): void {
  process.stderr.write(line + "\n");
}

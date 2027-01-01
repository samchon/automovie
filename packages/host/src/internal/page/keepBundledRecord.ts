import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import { hashText } from "../file/hashText";
import type { IKeptBundle } from "./IKeptBundle";
import type { IKeptBundleRecord } from "./IKeptBundleRecord";
import { bundleState } from "./bundleState";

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
      verify: (): boolean => bundleState.verifyBundleState(kept),
    };
  const started: number = Date.now();
  const files: Set<string> = new Set();
  const script: string = await build((all) =>
    all.forEach((one) => files.add(one)),
  );
  const state = bundleState.readBundleState([...files], started);
  if (state === null) {
    return {
      script,
      identity: hashText(script),
      files: [...files],
      verify: (): boolean => false,
    };
  }
  const identity: string = hashText(script);
  const record: IKeptBundleRecord = {
    version: 1,
    script,
    identity,
    states: state.states,
    folders: state.folders,
    seal: bundleState.bundleSeal(file, script, identity, state.states, state.folders),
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
    verify: (): boolean => bundleState.verifyBundleState(record),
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
  if (!bundleState.validBundleRecord(file, value)) {
    report(`The kept bundle at ${file} is damaged and is built again.`);
    return null;
  }
  if (bundleState.verifyBundleState(value)) return value;
  // An earlier verified bundle whose sources were edited and restored again.
  const prefix: string = `${path.basename(file)}.`;
  let names: string[];
  try {
    names = fs.readdirSync(path.dirname(file)).sort();
  } catch {
    return null;
  }
  for (const name of names) {
    if (!name.startsWith(prefix) || !/^[a-f0-9]{64}\.json$/u.test(name.slice(prefix.length))) continue;
    let prior: unknown;
    try {
      prior = JSON.parse(fs.readFileSync(path.join(path.dirname(file), name), "utf8"));
    } catch {
      continue;
    }
    if (bundleState.validBundleRecord(file, prior) && name === `${prefix}${prior.identity}.json` && bundleState.verifyBundleState(prior)) return prior;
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
    const names = fs.readdirSync(folder).filter((name) =>
      name.startsWith(prefix) && /^[a-f0-9]{64}\.json$/u.test(name.slice(prefix.length)),
    );
    if (names.length <= 16) return;
    const variants: { file: string; time: number }[] = [];
    for (const name of names) {
      const candidate = path.join(folder, name);
      const state = fs.lstatSync(candidate);
      if (!state.isFile()) continue;
      let record: unknown;
      try {
        record = JSON.parse(fs.readFileSync(candidate, "utf8"));
      } catch {
        continue;
      }
      if (bundleState.validBundleRecord(file, record) && name === `${prefix}${record.identity}.json`)
        variants.push({ file: candidate, time: state.mtimeMs });
    }
    variants.sort((a, b) => b.time - a.time);
    for (const stale of variants.slice(16)) fs.rmSync(stale.file, { force: true });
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

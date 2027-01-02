import * as fs from "node:fs";
import * as path from "node:path";

import { hashText } from "../file/hashText";
import { BUNDLE_INPUTS } from "./BUNDLE_INPUTS";
import type { IKeptBundleRecord } from "./IKeptBundleRecord";
import { bundleState } from "./bundleState";

/**
 * Record beside a bundle the sealed state of the files that it was made from, for
 * `hasBundleInputs`.
 *
 * @param folder The folder that holds the bundle.
 * @param files The bundle's inputs, by their full paths.
 * @param started When the bundling began, in Unix milliseconds.
 * @returns Whether the record stands. Where a file may be newer than the bundle,
 *   the bundle belongs to its run alone.
 */
export function recordBundleInputs(
  folder: string,
  files: readonly string[],
  started: number,
  fresh: readonly string[] = [],
): boolean {
  const record: string = path.join(folder, BUNDLE_INPUTS);
  const state = bundleState.readBundleState(files, started, fresh);
  if (state === null) {
    fs.rmSync(record, { force: true });
    return false;
  }
  const program: string = fs.existsSync(path.join(folder, "index.js"))
    ? fs.readFileSync(path.join(folder, "index.js"), "utf8")
    : "";
  const identity: string = hashText(program);
  const kept: IKeptBundleRecord = {
    version: 1,
    script: program,
    identity,
    states: state.states,
    folders: state.folders,
    seal: bundleState.bundleSeal(folder, program, identity, state.states, state.folders),
  };
  fs.writeFileSync(record, JSON.stringify(kept));
  return true;
}

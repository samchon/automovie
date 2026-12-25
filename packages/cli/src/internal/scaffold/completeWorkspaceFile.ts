import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";

import { renderScaffoldWorkspace } from "./renderScaffoldWorkspace";

/**
 * Complete a workspace file's missing catalog entries, and list a member it
 * does not cover, atomically.
 *
 * Writes the completed text beside the resolved target, then renames it over
 * the target unless another writer changed the file in between. Leaves no
 * pending file behind.
 *
 * @param member The member's path from the file's folder, with forward slashes.
 * @returns Whether the file now holds entries it lacked.
 * @throws When the file excludes the member, or changes during the install; run
 *   the command again after a change.
 */
export function completeWorkspaceFile(file: string, member?: string): boolean {
  const target: string = fs.realpathSync(file);
  const source: string = fs.readFileSync(target, "utf8");
  let next: string;
  try {
    next = renderScaffoldWorkspace({
      type: "complete",
      directory: path.dirname(file),
      source,
      ...(member === undefined ? {} : { member }),
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message.includes(file)) throw error;
    throw new Error(
      `Invalid ${file}: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  if (next === source) return false;
  const pending: string = `${target}.${randomUUID()}.tmp`;
  const descriptor: number = fs.openSync(
    pending,
    "wx",
    fs.statSync(target).mode,
  );
  let renamed: boolean = false;
  try {
    try {
      fs.writeFileSync(descriptor, next);
    } finally {
      fs.closeSync(descriptor);
    }
    const current: string = fs.readFileSync(target, "utf8");
    if (current === next) return true;
    if (current !== source)
      throw new Error(`${file} changed during install. Run the command again.`);
    fs.renameSync(pending, target);
    renamed = true;
  } finally {
    if (!renamed) fs.unlinkSync(pending);
  }
  return true;
}
